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
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const PI=Math.PI*2;

/** Author-only 3D bough and lobe factory. No imagery, stock shaders or stock material
 * mutation. Every tree is supported in its original exact row's local metre bounds. */
export function makeCrowns(roots:readonly Root[],origin:Pt,art:boolean):CrownLayer{
 const p:number[]=[],normal:number[]=[],color:number[]=[],leaf:number[]=[],ids:number[]=[],indices:number[]=[];
 const spans:Span[]=[];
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
   leaf.push(skin);ids.push(root.eligible?spans.length+1:0);return i;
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
  const lobe=(center:T.Vector3,lx:number,ly:number,lz:number,yaw:number,detail:number,K:number,R:number,thin:number,tint:number)=>{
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
     const pos=spin(a*lx*off,b*ly,c*lz*off).add(center);
     const n=spin(a/lx,b/ly,c/lz).normalize();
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
  const lean=(r()-.5)*.085,lean2=(r()-.5)*.072;
  if(!detail){
   tube(local(0,0,0),local(lean,.76,lean2),W*.022,W*.009,4);
   if(hi){
    lobe(local(lean*.45,.45,lean2*.6),W*.357,H*.29,W*.353,phase,.05,6,2,.62,.92);
    lobe(local(lean,.75,lean2),W*.203,H*.243,W*.204,phase,.05,6,2,.62,.98);
   }else{
    lobe(local(lean,.71,lean2),W*(.365+.036*r()),H*.266,W*.367,phase,.055,7,3,1,.98);
   }
  }else if(!hi){
   // Broadleaf: eccentric crown with a visible lower crotch and tied
   // anatomical branch tips. The 4 medium boughs avoid an ornamental
   // equidistant "standard tree". Crown leaves obscure joints naturally.
   const t0=local(0,0,0),t1=local(lean*.42,.415,lean2*.45),t2=local(lean,.839,lean2);
   tube(t0,t1,W*.024,W*.019);tube(t1.clone().multiplyScalar(.90),t2,W*.020,W*.006);
   lobe(local(lean*.82,.793,lean2*.74),W*.200,H*.191,W*.196,phase,.185,8,3,1,.95+.14*r());
   const N=kind===0?6:5;
   for(let j=0;j<N;j++){
    const a=phase+j*PI/N+(r()-.5)*.75,d=(.158+.071*r())*(kind===0?1.065:1.);
    const top=.596+.244*r(),depth=.116+.051*r(),dx=Math.cos(a),dz=Math.sin(a);
    const start=local(lean*.61,.38+.17*r(),lean2*.61),tip=local(dx*d+lean*.35,top,dz*d+lean2*.35);
    tube(start,tip,W*(.008+.005*r()),W*.0033,4);
    lobe(tip,W*(.137+.025*r()),H*(depth*(kind===0?.91:1.06)),W*(.123+.047*r()),a,.18,8,3,1,.81+.20*r());
    // The upper sprig leans away from its twig and keeps overlaps local.
    const A=a+.11+.34*r(),dd=d+.046,plus=local(Math.cos(A)*dd+lean*.31,top+.041,Math.sin(A)*dd+lean2*.31);
    lobe(plus,W*(.084+.028*r()),H*(.045+.046*r()),W*(.069+.024*r()),A,.172,7,2,1,.84+.21*r());
   }
  }else{
   // Conifer: progressively shorter and differently phased boughs on a
   // single terminal leader; radially tapered whorls with real gaps.
   const t=local(lean,.963,lean2);
   tube(local(0,0,0),t,W*.018,W*.003);
   const N=6;
   for(let k=0;k<N;k++){
    const Ht=.29+k*.108, length=(kind===2?.391:.346)*(1-.123*k),phase2=phase+k*2.3999632+.41*r();
    for(let j=0;j<4;j++){
     const a=phase2+j*PI/4+(r()-.5)*.42,R=length*(.82+.19*r()),ux=Math.cos(a),uz=Math.sin(a),shoulder=Ht+(r()-.5)*.034;
     const c=local(ux*R*.54+lean*Ht,shoulder-.020,uz*R*.54+lean2*Ht);
     lobe(c,W*R*.51,H*(.037+.014*r()),W*(.062+.019*r())*(1-k*.074),a,.16,7,2,.55,.87+.18*r());
     // Every lobe has an actual load path to the trunk. The twig runs
     // to the exact ellipsoid centre and starts along the leader line.
     tube(local(lean*(shoulder/.963),shoulder,lean2*(shoulder/.963)),c,W*.0049,W*.0018,4);
    }
   }
   lobe(local(lean*.96,.93,lean2*.93),W*.063,H*.068,W*.064,phase,.14,7,2,.55,.99);
  }
  spans.push({root,key:root.key,from:at0,to:p.length/3,indexFrom:i0,indexTo:indices.length,triangles:(indices.length-i0)/3,bounds:[...lo,...mx],vertical:[lo[1],mx[1]]});
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 geometry.setAttribute('paint',new T.Float32BufferAttribute(color,3));
 geometry.setAttribute('foliage',new T.Float32BufferAttribute(leaf,1));
 geometry.setAttribute('owner',new T.Float32BufferAttribute(ids,1));
 geometry.setIndex(new T.Uint32BufferAttribute(indices,1));
 geometry.computeBoundingSphere();
 return {geometry,spans};
}

export function crownMaterial(){
 return new T.ShaderMaterial({
  uniforms:{woodSun:{value:SUN}},side:T.DoubleSide,depthWrite:true,depthTest:true,transparent:false,
  vertexShader:`
   attribute vec3 paint;attribute float foliage;
   varying vec3 vSurface,vN,vM;varying float vThin;
   void main(){
    vSurface=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vM=paint;vThin=foliage;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform vec3 woodSun;varying vec3 vSurface,vN,vM;varying float vThin;
   void main(){
    vec3 n=normalize(vN),ray=cameraPosition-vSurface;
    float d=dot(n,woodSun), diffuse=max(0.,d);
    float sky=.34+.29*clamp(.46+.54*n.y,0.,1.);
    float bounced=.17*(1.-clamp(n.y+.45,0.,1.));
    float through = vThin*(.13+.14*smoothstep(.1,.84,dot(normalize(ray),-woodSun)))*smoothstep(.10,.94,-d);
    vec3 lit=vM*(sky+bounced+.53*diffuse)+vM*vec3(1.21,1.14,.53)*through;
    float air=.06*smoothstep(340.,1200.,length(ray));
    gl_FragColor=vec4(mix(lit,vec3(.20,.26,.27),air),1.);
    #include <colorspace_fragment>
   }`
 });
}
