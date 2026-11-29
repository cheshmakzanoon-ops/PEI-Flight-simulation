import * as T from 'three';
type Peak={x:number;z:number;ground:number;height:number;radius:number};
const down=new T.Vector3(0,1,0);
type Wood={p:T.Vector3;q:T.Vector3;radius:number};
const cap=(x:number,a:number,b:number)=>Math.max(a,Math.min(x,b));
/** Interpreted historical crown peaks, not registered living trees. */
export function quadCanopy(peaks:readonly Peak[],tex:T.Texture){
 const group=new T.Group();group.name='Historical Quad canopy envelope';
 const stock=new T.PlaneGeometry(1,1),uv=stock.getAttribute('uv');
 for(let i=0;i<uv.count;i++)uv.setXY(i,.252+uv.getX(i)*.246,.004+uv.getY(i)*.488);
 const wood=new T.CylinderGeometry(.64,1,1,8,1);
 const foliage=new T.MeshStandardMaterial({map:tex,color:0xeaecc9,roughness:.89,alphaTest:.38,side:T.DoubleSide});
 const bark=new T.MeshStandardMaterial({color:0x706554,roughness:.96});
 bark.customProgramCacheKey=()=> 'quad-bark-v2';
 bark.onBeforeCompile=q=>{
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\n varying vec2 bUV;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\n bUV=uv;');
  q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\n varying vec2 bUV;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float grain=sin(95.*bUV.x+sin(bUV.y*3.1)+sin(bUV.y*.42)*2.);
    float furrow=1.-smoothstep(-.86,-.39,grain);
    float f=1.-smoothstep(.024,.134,fwidth(bUV.x));
    diffuseColor.rgb*= (.93+.11*sin(23.2*bUV.x+cos(2.3*bUV.y)))*(1.-.22*furrow*f);
    `);
 };
 let seed=204291817;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/0x100000000;};
 const trunkP:number[]=[],trunkUV:number[]=[],trunkI:number[]=[];
 const stems:Wood[]=[],leaves:{p:T.Vector3;angles:T.Euler;size:T.Vector2;shade:T.Color}[]=[];
 const branches=(p:T.Vector3,q:T.Vector3,radius:number)=>stems.push({p,q,radius});
 for(const t of peaks){
  const root=new T.Vector3(t.x,t.ground-.14,t.z),height=t.height,r=t.radius;
  const lean=t.radius*.17,theta=rnd()*Math.PI*2;
  const sides=12,end=7,first=trunkP.length/3,baseR=cap(.22+height*.014,.26,.64);
  for(let j=0;j<=end;j++){
   const u=j/end,away=lean*u*u,radius=baseR*(1-.86*Math.pow(u,.73));
   for(let i=0;i<=sides;i++){
    const a=Math.PI*2*i/sides,w=1+.083*Math.cos(5*a+theta)+.039*Math.sin(7*a+.6*u);
    trunkP.push(root.x+Math.cos(theta)*away+Math.cos(a)*radius*w,root.y+height*.81*u,root.z+Math.sin(theta)*away+Math.sin(a)*radius*w);
    trunkUV.push(a*baseR,height*.81*u);
    if(j<end&&i<sides){
     const k=first+j*(sides+1)+i,l=k+sides+1;
     trunkI.push(k,l,k+1,k+1,l,l+1);
    }
   }
  }
  const centerAt=(rise:number)=>{
   const t=cap(rise/(height*.81),0,1)*end;
   const i=Math.min(end-1,Math.floor(t)),k=t-i;
   const a=i/end,b=(i+1)/end;
   const w=lean*(a*a*(1-k)+b*b*k);
   return new T.Vector3(root.x+Math.cos(theta)*w,root.y+rise,root.z+Math.sin(theta)*w);
  };
  for(let j=0;j<17;j++){
   const azi=theta+j*2.39996322973,band=(j+.7)/17,hh=height*(.51+.36*band);
   const f0=centerAt(hh*.91);
   const length=r*(.50+.33*rnd())*(.72+.28*Math.sin(band*Math.PI));
   const tip=f0.clone().add(new T.Vector3(Math.cos(azi)*length,height*(.06+.077*rnd()),Math.sin(azi)*length));
   branches(f0,tip,cap(.18+height*.006,.17,.38)*(1-band*.54));
   for(let j0=0;j0<5;j0++){
    const ra=azi+(rnd()-.5)*1.15;
    const p=f0.clone().lerp(tip,.51+rnd()*.52);
    p.add(new T.Vector3(Math.cos(ra)*r*.17*rnd(),height*(.018+rnd()*.074),Math.sin(ra)*r*.17*rnd()));
    if(p.y>root.y+height*.96)p.y=root.y+height*.96;
    const s=r*(.34+.54*rnd()),c=.72+.27*rnd();
    leaves.push({p,angles:new T.Euler((rnd()-.48)*1.5,ra+j0*1.24,(rnd()-.54)*1.16),
      size:new T.Vector2(s,s*(.68+rnd()*.44)),shade:new T.Color(c,.98*c,.78*c+ .08)});
   }
  }
 }
 const p=new T.Object3D();
 const branchesDraw=new T.InstancedMesh(wood,bark,stems.length);branchesDraw.name='Connected canopy members';
 for(const [i,{p:a,q:b,radius}]of stems.entries()){
  const direction=b.clone().sub(a),l=direction.length();
  p.position.copy(a).lerp(b,.5);p.quaternion.setFromUnitVectors(down,direction.normalize());p.scale.set(radius,l,radius);
  p.updateMatrix();branchesDraw.setMatrixAt(i,p.matrix);
 }
 const leafDraw=new T.InstancedMesh(stock,foliage,leaves.length);
 for(const [i,a]of leaves.entries()){
  p.position.copy(a.p);p.rotation.copy(a.angles);p.scale.set(a.size.x,a.size.y,1);p.updateMatrix();
  leafDraw.setMatrixAt(i,p.matrix);leafDraw.setColorAt(i,a.shade);
 }
 const trunkGeo=new T.BufferGeometry();
 trunkGeo.setAttribute('position',new T.Float32BufferAttribute(trunkP,3));
 trunkGeo.setAttribute('uv',new T.Float32BufferAttribute(trunkUV,2));
 trunkGeo.setIndex(trunkI);trunkGeo.computeVertexNormals();trunkGeo.computeBoundingSphere();
 const treeDraw=new T.Mesh(trunkGeo,bark);treeDraw.name='Continuous buttress and tapered trunks';treeDraw.castShadow=true;treeDraw.receiveShadow=true;group.add(treeDraw);
 for(const d of [branchesDraw,leafDraw]){d.castShadow=true;d.receiveShadow=true;d.instanceMatrix.needsUpdate=true;d.computeBoundingSphere();group.add(d);}
 return group;
}
