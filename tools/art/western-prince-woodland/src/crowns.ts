import * as T from 'three';

export type RGB=readonly [number,number,number];
export type Row=readonly [number,number,number,number,number,number,number,number];
export type Pt=readonly [number,number,number];
export type Root=Readonly<{key:string;row:Row;grade:number;envelope:readonly number[];eligible:boolean;why:string}>;
export const SUN=new T.Vector3(-.60,.74,-.31).normalize();
export const PIGMENTS=[ [.088,.128,.040],[.052,.111,.035],[.033,.076,.029],[.027,.068,.024] ] as const;
export const gamma=(v:number)=>v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055;
export const sat=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(a:number,b:number,v:number)=>{const x=sat((v-a)/(b-a));return x*x*(3-2*x)};
function rng(seed:number){return()=>{seed=Math.imul(seed^(seed>>>16),0x21f0aaad);seed=Math.imul(seed^(seed>>>15),0x735a2d97);seed^=seed>>>15;return(seed>>>0)/4294967296}}
function rootSeed(row:Row){const a=new Float32Array(row),w=new Uint32Array(a.buffer);let h=0x811c9dc5;for(const f of w)h=Math.imul(h^f,0x01000193);return h||1}
export function rootedLight(n:Pt,albedo:Pt,foliage:number,dist:number,viewDot:number):Pt{
 const d=n[0]*SUN.x+n[1]*SUN.y+n[2]*SUN.z;
 const diffuse=Math.max(0,d),skylight=.34+.29*sat(.46+.54*n[1]);
 const bounced=.17*(1-sat(n[1]+.45));
 const through=foliage*(.13+.14*ease(.1,.84,viewDot))*ease(.10,.94,-d);
 const air=.06*ease(340,1200,dist);
 const y=[0,1,2].map(i=>albedo[i]*(skylight+bounced+.53*diffuse)
  + albedo[i]*[1.21,1.14,.53][i]*through);
 return [y[0]*(1-air)+.20*air,y[1]*(1-air)+.26*air,y[2]*(1-air)+.27*air];
}
type Local=(u:number,v:number,w:number)=>T.Vector3;
export type Span={key:string;root:Root;from:number;to:number;indexFrom:number;indexTo:number;triangles:number;bounds:readonly number[];vertical:readonly number[]};
export type CrownLayer={geometry:T.BufferGeometry;spans:readonly Span[]};

const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const PI=Math.PI*2;

/** Author-only 3D bough and lobe factory. No imagery, stock shaders or stock material
 * mutation. Every tree is supported in its original exact row's local metre bounds. */
export function makeCrowns(roots:readonly Root[],origin:Pt,art:boolean):CrownLayer{
 const p:number[]=[],normal:number[]=[],color:number[]=[],leaf:number[]=[],ids:number[]=[],indices:number[]=[];
 const spans:Span[]=[];
 const isAuthored:number[]=[];
 for(const root of roots){
  const row=root.row,[x,y,z,H,W,kind,tone]=row,hi=kind>=2,detail=art&&root.eligible;
  const r=rng(rootSeed(row)),phase=r()*PI,at0=p.length/3,i0=indices.length,originX=x-origin[0],originY=y-origin[1],originZ=z-origin[2];
  const local:Local=(a,b,c)=>v(a*W,b*H,c*W);
  const base=(PIGMENTS[kind]??PIGMENTS[0]).map(k=>k*(.90+.17*tone));
  const lo=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
  const vertex=(q:T.Vector3,n:T.Vector3,skin:number,shade:number)=>{
   const a=Math.fround(q.x+originX),b=Math.fround(q.y+originY),c=Math.fround(q.z+originZ);
   if(Math.hypot(a-originX,c-originZ)>W*.50001||b<originY-.00001||b>originY+H+.00001)throw Error('Woodland extent: '+root.key);
   for(const [i,k]of [a,b,c].entries()){lo[i]=Math.min(lo[i],k);mx[i]=Math.max(mx[i],k);}
   const i=p.length/3;p.push(a,b,c);normal.push(n.x,n.y,n.z);
   if(skin>0)color.push(base[0]*shade,base[1]*shade,base[2]*shade);
   else color.push(.069*shade,.049*shade,.032*shade);
   leaf.push(skin);ids.push(root.eligible?spans.length+1:0);isAuthored.push(detail?1:0);return i;
  };
  const xyz=(i:number)=>v(p[i*3],p[i*3+1],p[i*3+2]);
  const tri=(a:number,b:number,d:number,out:T.Vector3)=>{
   if(b===d||a===b||d===a)throw Error('Woodland duplicate index');
   const n=xyz(b).sub(xyz(a)).cross(xyz(d).sub(xyz(a)));
   if(n.lengthSq()<1e-12)throw Error('Woodland degenerate triangle: '+root.key);
   if(n.dot(out)<0)indices.push(a,d,b);else indices.push(a,b,d);
  };
  // Capped, tapered stem. Stems begin exactly at the stock root Y. The
  // accepted original facet crosses the vertical first stem, not a decal gap.
  const tube=(a:T.Vector3,b:T.Vector3,ra:number,rb:number,K=5)=>{
   const d=b.clone().sub(a).normalize(),U=d.clone().cross(Math.abs(d.y)>.91?v(1,0,0):v(0,1,0)).normalize(),V=d.clone().cross(U).normalize();
   const A:number[]=[],B:number[]=[],u:T.Vector3[]=[];let j=0;
   for(;j<K;j++){
    const ang=j*PI/K,m=U.clone().multiplyScalar(Math.cos(ang)).addScaledVector(V,Math.sin(ang));
    u.push(m);const foot=a.clone().addScaledVector(m,ra);if(a.y===0)foot.y=0;
    A.push(vertex(foot,m,0,.81+j*.05));B.push(vertex(b.clone().addScaledVector(m,rb),m,0,.94+j*.04));
   }
   const fa=vertex(a,d.clone().negate(),0,.70),fb=vertex(b,d,0,.99);
   for(j=0;j<K;j++){
    const k=(j+1)%K,n=u[j].clone().add(u[k]);
    tri(A[j],A[k],B[j],n);tri(A[k],B[k],B[j],n);tri(fa,A[k],A[j],d.clone().negate());tri(fb,B[j],B[k],d);
   }
  };
  // An irregular convex/star-shaped lobe shell. Closed poles and shared
  // longitude geometry: no camera-facing quad, alphatest, card or copied atlas.
  const lobe=(center:T.Vector3,lx:number,ly:number,lz:number,yaw:number,detail:number,K:number,R:number,thin:number,tint:number,bend=0)=>{
   ly=Math.min(ly,H*.9998-center.y);
   if(ly<=0)throw Error("Empty authored lobe");
   const q=r()*PI,t=r()*PI,Sin=Math.sin(yaw),Cos=Math.cos(yaw);
   const spin=(a:number,b:number,c:number)=>v(a*Cos-c*Sin,b,a*Sin+c*Cos);
   const rings:number[][]=[];
   for(let j=1;j<=R;j++){
    const ang=j*Math.PI/(R+1),b=Math.cos(ang),h=Math.sin(ang),ring:number[]=[];
    for(let i=0;i<K;i++){
     const Az=PI*i/K,a=h*Math.cos(Az),c=h*Math.sin(Az);
     const off=1+detail*(.62*Math.sin(3*Az+q)*h+.38*Math.sin(5*Az+t+ang*2.3)*h);
     const L=a*off,fold=bend*L*(.34-.59*L);
     const pos=spin(L*lx,(b+fold)*ly,c*lz*off).add(center);
     const n=spin((a-b*bend*(.34-1.18*L))/lx,b/ly,c/lz).normalize();
     const shade=tint*(.88+.11*ease(-.56,.7,b)+.055*Math.sin(Az+q)*h);
     ring.push(vertex(pos,n,thin,shade));
    }rings.push(ring);
   }
   const top=vertex(center.clone().add(v(0,ly,0)),v(0,1,0),thin,tint*1.04);
   const bottom=vertex(center.clone().sub(v(0,ly,0)),v(0,-1,0),thin,tint*.78);
   const out=(a:number,b:number,c:number)=>xyz(a).add(xyz(b)).add(xyz(c)).multiplyScalar(1/3)
    .sub(v(originX+center.x,originY+center.y,originZ+center.z));
   const f=(a:number,b:number,c:number)=>tri(a,b,c,out(a,b,c));
   for(let i=0;i<K;i++){
    const m=(i+1)%K;
    f(top,rings[0][i],rings[0][m]);f(bottom,rings[R-1][m],rings[R-1][i]);
    for(let j=0;j<R-1;j++){
     const a=rings[j][i],b=rings[j][m],c=rings[j+1][i],d=rings[j+1][m];f(a,c,b);f(c,d,b);
    }
   }
  };
  let lean=(r()-.5)*.085,lean2=(r()-.5)*.072;
  let freeX=0,freeZ=0,competition=0;
  if(detail){
   for(const q of roots){if(q===root)continue;
    const dx=q.row[0]-x,dz=q.row[2]-z,d=Math.hypot(dx,dz);
    if(d>.001&&d<33){
     const load=(1-d/33)**2*Math.min(1.6,q.row[3]/H);
     freeX-=dx/d*load;freeZ-=dz/d*load;competition+=load;
    }
   }
   const f=Math.hypot(freeX,freeZ);
   if(f>1e-9){freeX/=f;freeZ/=f;}
   lean+=freeX*.024;lean2+=freeZ*.024;
  }
  const open=(a:number)=>Math.cos(a)*freeX+Math.sin(a)*freeZ;

  if(!detail){
   tube(local(0,0,0),local(lean,.76,lean2),W*.022,W*.009,4);
   if(hi){
    lobe(local(lean*.45,.45,lean2*.6),W*.357,H*.29,W*.353,phase,.05,6,2,.62,.92);
    lobe(local(lean,.75,lean2),W*.203,H*.243,W*.204,phase,.05,6,2,.62,.98);
   }else{
    lobe(local(lean,.71,lean2),W*(.365+.036*r()),H*.266,W*.367,phase,.055,7,3,1,.98);
   }
  }else if(!hi){
   // Relatively thick inner mid-crown of an older open-grown tree, not
   // a bouquet of visually floating leaves. Heights are construction.
   const foot=local(0,0,0),crotch=.30+.09*r()+.025*ease(0,2,competition);
   const t1=local(lean*.35,crotch,lean2*.40),t2=local(lean,.878,lean2);
   tube(foot,t1,W*.027,W*.020);tube(t1.clone().multiplyScalar(.90),t2,W*.021,W*.006);
   // Soft joined core gives shade/density to avoid an exaggerated lace silhouette.
   const coreY=.695+.047*r();
   lobe(local(lean*.62,coreY,lean2*.64),W*(.242+.019*r()),H*(.22+.014*r()),W*.259,phase,.233,9,3,1,.89+.16*r());
   const N=kind===0?6:5,base=.46+.075*r();
   let primary=phase+(r()-.5)*.6;
   for(let j=0;j<N;j++){
    const a=primary+j*2.39996+(r()-.5)*.52,cast=open(a);
    const spread=(.162+.061*r()+.024*cast)*(kind===0?1.028:1.);
    const branchY=base+.05*(j%3)+.255*r()-.018*cast,depth=.132+.046*r();
    const dx=Math.cos(a),dz=Math.sin(a);
    const k=crotch+.12+.13*r(),bar=t1.clone().lerp(t2,(k-crotch)/(.878-crotch));
    const tip=local(dx*spread+lean*.44,branchY,dz*spread+lean2*.44);
    tube(bar,tip,W*(.011+.005*r()),W*.0037,4);
    lobe(tip,W*(.147+.035*r()),H*depth,W*(.123+.050*r()),a,.20,8,3,1,.85+.20*r());
    const B=a+.18+.40*r(),sd=spread+(.019+.031*r());
    const textureLevel=(j%3===0?-.044:.066)+(r()-.5)*.067;
    const budding=local(Math.cos(B)*sd+lean*.39,branchY+textureLevel,Math.sin(B)*sd+lean2*.39);
    lobe(budding,W*(.090+.028*r()),H*(.073+.043*r()),W*(.075+.037*r()),B,.22,7,2,1,.84+.24*r());
   }
  }else{
   // Mixed apparent age. Uneven bough stations, fewer summit branches,
   // asymmetric open-edge reach and bent fan leaf sheaths, not disks.
   const t=local(lean,.965,lean2);
   tube(local(0,0,0),t,W*.019,W*.003);
   const N=5+(r()>.45?1:0),low=.20+.16*r()+.046*ease(.6,2.5,competition);
   const w0=(kind===2?.412:.363)*(.94+.065*r());
   const coreY=.62+(r()-.5)*.09;
   lobe(local(lean*.59,coreY,lean2*.59),W*.11,H*.25,W*.120,phase,.19,7,2,.68,.84);
   for(let k=0;k<N;k++){
    const v0=k/(N-1),Hv=low+(.831-low)*Math.pow(v0,.84)+(r()-.5)*.040;
    const reach=w0*Math.pow(1-v0*.79,.86);
    const swirl=phase+k*2.39996+(r()-.5)*1.17;
    const jN=k===N-1?3:(k===0?4:3+(r()>.31?1:0)+(r()>.86?1:0));
    for(let j=0;j<jN;j++){
     const a=swirl+j*PI/jN+(r()-.5)*.55;
     const R=reach*(.77+.17*r()+.10*open(a)),ux=Math.cos(a),uz=Math.sin(a);
     const shoulder=Hv+(r()-.5)*.058;
     const yaw=a+(r()-.5)*.30,soilT=.051+.018*r();
     const c=local(ux*R*.55+lean*Hv,shoulder-.02,uz*R*.55+lean2*Hv);
     lobe(c,W*R*.49,H*soilT,W*(.066+.026*r())*(1-v0*.52),yaw,.21,7,2,.68,.88+.19*r(), .66+.36*r());
     tube(local(lean*(shoulder/.965),shoulder,lean2*(shoulder/.965)),c,W*.0054,W*.0021,4);
    }
   }
   lobe(local(lean*.94,.913,lean2*.94),W*.064,H*.086,W*.072,phase,.20,7,2,.61,.98);
  }

  spans.push({root,key:root.key,from:at0,to:p.length/3,indexFrom:i0,indexTo:indices.length,triangles:(indices.length-i0)/3,bounds:[...lo,...mx],vertical:[lo[1],mx[1]]});
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 geometry.setAttribute('paint',new T.Float32BufferAttribute(color,3));
 geometry.setAttribute('foliage',new T.Float32BufferAttribute(leaf,1));
 geometry.setAttribute('owner',new T.Float32BufferAttribute(ids,1));
 geometry.setAttribute('authoredShape',new T.Float32BufferAttribute(isAuthored,1));
 geometry.setAttribute('lightOcclusion',new T.Float32BufferAttribute(new Float32Array(ids.length),1));
 geometry.setIndex(new T.Uint32BufferAttribute(indices,1));
 geometry.computeBoundingSphere();
 return {geometry,spans};
}

export function crownMaterial(){
 return new T.ShaderMaterial({
  uniforms:{woodSun:{value:SUN}},side:T.DoubleSide,depthWrite:true,depthTest:true,transparent:false,
  vertexShader:`
   attribute vec3 paint;attribute float foliage,authoredShape,lightOcclusion;
   varying vec3 vSurface,vN,vM;varying float vThin,vAuthored,vBlock;
   void main(){
    vSurface=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vM=paint;vThin=foliage;vAuthored=authoredShape;vBlock=lightOcclusion;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform vec3 woodSun;varying vec3 vSurface,vN,vM;varying float vThin,vAuthored,vBlock;
   void main(){
    vec3 n=normalize(vN),ray=cameraPosition-vSurface;
    float d=dot(n,woodSun), diffuse=max(0.,d);
    float sky=.34+.29*clamp(.46+.54*n.y,0.,1.);
    float bounced=.17*(1.-clamp(n.y+.45,0.,1.));
    float through = vThin*(.13+.14*smoothstep(.1,.84,dot(normalize(ray),-woodSun)))*smoothstep(.10,.94,-d);
    vec3 lit=vM*(sky+bounced+.53*diffuse)+vM*vec3(1.21,1.14,.53)*through;
    if(vAuthored>.5){
     float blocked=clamp(vBlock,0.,1.),visibility=1.-blocked*.87;
     // Bounded broad summer sun and warm-green thin foliage transmission.
     // Forward light comes from an actual fixed-direction polygon occluder chart.
     float glareDot=dot(normalize(ray),-woodSun);
     float thin=vThin*(.19+.34*smoothstep(.07,.88,glareDot))*smoothstep(.09,.98,-d);
     float diffuseNew=diffuse*.81*visibility;
     float amb=(.44+.32*clamp(.43+.57*n.y,0.,1.)+.18*(1.-clamp(n.y+.2,0.,1.)))*(1.-.19*blocked);
     lit=vM*vec3(amb*.95,amb,amb*1.08)+vM*vec3(1.14,1.107,.84)*diffuseNew+
       vM*vec3(1.42,1.24,.49)*thin*(.43+visibility*.57);
    }
    float air=.06*smoothstep(340.,1200.,length(ray));
    gl_FragColor=vec4(mix(lit,vec3(.20,.26,.27),air),1.);
    #include <colorspace_fragment>
   }`
 });
}
