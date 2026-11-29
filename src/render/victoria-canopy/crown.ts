import * as T from 'three';
import {CROWN_ECHO_CM,CROWN_SUPPORT_CM} from './samples.generated.ts';
import {generateLeafSprays} from './leaves.ts';
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z),up=v(0,1,0);
class Batch{
 pos:number[]=[];norm:number[]=[];col:number[]=[];uv:number[]=[];
 vertex(p:T.Vector3,n:T.Vector3,c:T.Color,u:number,w:number){this.pos.push(p.x,p.y,p.z);this.norm.push(n.x,n.y,n.z);this.col.push(c.r,c.g,c.b);this.uv.push(u,w);}
 tri(a:T.Vector3,b:T.Vector3,c:T.Vector3,col:T.Color){
  const N=b.clone().sub(a).cross(c.clone().sub(a));if(N.lengthSq()<1e-12)return;N.normalize();for(const P of [a,b,c])this.vertex(P,N,col,.0117,.0117);
 }
 limb(a:T.Vector3,b:T.Vector3,r:number,tip:number,color:T.Color,sides:number){
  const dir=b.clone().sub(a);if(dir.lengthSq()<.01)return;dir.normalize();
  const tangent=dir.clone().cross(Math.abs(dir.y)>.9?v(0,0,1):up).normalize(),bit=dir.clone().cross(tangent).normalize();
  const side=(i:number)=>tangent.clone().multiplyScalar(Math.cos(2*Math.PI*i/sides)).addScaledVector(bit,Math.sin(2*Math.PI*i/sides));
  for(let i=0;i<sides;i++){const l=side(i),m=side(i+1);
   const P=a.clone().addScaledVector(l,r),Q=a.clone().addScaledVector(m,r),R=b.clone().addScaledVector(m,tip),S=b.clone().addScaledVector(l,tip);
   for(const [p,n]of [[P,l],[Q,m],[R,m],[P,l],[R,m],[S,l]])this.vertex(p,n,color,.0117,.0117);
  }
 }
 card(center:T.Vector3,c:T.Color,rng:()=>number,size:number,variant:number){
  const az=rng()*Math.PI*2,nx=Math.cos(az),nz=Math.sin(az),tilt=(rng()-.37)*1.45;
  const U=v(nz,0,-nx),V=v(-nx*Math.sin(tilt),Math.cos(tilt),-nz*Math.sin(tilt));
  // Smooth non-billboard leaf lighting across individually intersecting bunches.
  const N=U.clone().cross(V).addScaledVector(up,.46).normalize(),width=size*(.83+.27*rng()),height=size*(.76+.27*rng());
  const bend=size*(.07+.1*rng()),base=center.clone().addScaledVector(V,-height*.5),top=center.clone().addScaledVector(V,height*.5);
  const B0=base.clone().addScaledVector(U,-width*.5),B1=base.clone().addScaledVector(U,width*.5),T0=top.clone().addScaledVector(U,-width*.5).addScaledVector(N,bend),T1=top.clone().addScaledVector(U,width*.5).addScaledVector(N,bend);
  // The first atlas corner has a tiny reserved bark texel; leaf sprites use a guarded inner inset.
  const u=(variant&1)*.5,w=(variant>>1)*.5,hx=.466,hy=.463;
  for(const [p,x,y] of [[B0,0,0],[B1,1,0],[T0,0,1],[B1,1,0],[T1,1,1],[T0,0,1]]as const)this.vertex(p,N,c,u+.026+x*hx,w+.026+y*hy);
 }
 geometry(){const g=new T.BufferGeometry();for(const [n,arr,size]of [['position',this.pos,3],['normal',this.norm,3],['color',this.col,3],['uv',this.uv,2]]as const)g.setAttribute(n,new T.Float32BufferAttribute(arr,size));g.computeBoundingBox();g.computeBoundingSphere();return g;}
}
function prng(s:number){return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const avg=(ps:T.Vector3[])=>ps.reduce((a,b)=>a.add(b),v(0,0,0)).multiplyScalar(1/ps.length);
function boughs(b:Batch,foot:T.Vector3,pts:T.Vector3[],depth:number,max:number,n:number){
 if(!pts.length)return;const c=avg(pts),shade=new T.Color(depth?0x55483a:0x655748);
 if(depth===max||pts.length<=4){const apex=c.clone();apex.y-=.14;b.limb(foot,apex,Math.max(.029,.024*Math.sqrt(pts.length)),.018,shade,5);return;}
 const d=c.clone().sub(foot),div=depth? .42:.30,tip=foot.clone().add(v(d.x*div,d.y*(depth?.47:.33),d.z*div));tip.x+=.026*Math.sin(n*13);tip.z+=.024*Math.cos(n*7);
 const r=Math.max(.036,.023*Math.sqrt(pts.length));b.limb(foot,tip,r,.83*r,shade,depth?6:8);
 const a=pts.reduce((a,p)=>p.distanceToSquared(c)>a.distanceToSquared(c)?p:a),z=pts.reduce((m,p)=>p.distanceToSquared(a)>m.distanceToSquared(a)?p:m);
 let g1:T.Vector3[]=[],g2:T.Vector3[]=[];let A=a.clone(),Z=z.clone();
 for(let j=0;j<3;j++){g1=[];g2=[];for(const p of pts)(p.distanceToSquared(A)<p.distanceToSquared(Z)?g1:g2).push(p);
  if(!g1.length||!g2.length)break;A=avg(g1);Z=avg(g2);}
 if(!g1.length||!g2.length){b.limb(tip,c,.08,.026,shade,6);return;}
 boughs(b,tip,g1,depth+1,max,n*2+1);boughs(b,tip,g2,depth+1,max,n*2+2);
}
export function makeVictoriaCrown(sample:(x:number,z:number)=>number){
 const t=generateLeafSprays();function tier(near:boolean){
  const b=new Batch(),rng=prng(near?0x791476:0x87459);const records=CROWN_ECHO_CM.slice(0,near?222:58);
  const nodes=records.map(([e,s,h])=>v(e/100,sample(e/100,s/100)+h/100,s/100));
  const feet=CROWN_SUPPORT_CM.map(([e,s])=>v(e/100,sample(e/100,s/100)-.18,s/100));
  const members:T.Vector3[][]=feet.map(()=>[]);for(const p of nodes){const sq=feet.map(q=>(p.x-q.x)**2+(p.z-q.z)**2);members[sq[0]<sq[1]?0:1].push(p);}
  feet.forEach((x,i)=>boughs(b,x,members[i],0,near?4:2,i+1));const bark=b.pos.length/3;
  for(let i=0;i<nodes.length;i++){const p=nodes[i],cap=p.y+(records[i][3]-records[i][2])/100;
   const sky=T.MathUtils.clamp((p.y-3)/9,0,1),hue=new T.Color().setHSL(.236+rng()*.068,.255+.085*rng(),.185+sky*.110+.040*rng(),T.SRGBColorSpace);
   const m=near?7:4,r=near?.56:.86,size=(near?1.15:1.85)*(.85+.34*rng());
   for(let j=0;j<m;j++){const angle=rng()*Math.PI*2,rad=r*Math.sqrt(rng()),dy=(rng()-.48)*r;
    const q=p.clone().add(v(Math.cos(angle)*rad,dy,Math.sin(angle)*rad));q.y=Math.min(q.y,cap-size*.60);const rgb=hue.clone().multiplyScalar(.86+.29*rng());
    b.card(q,rgb,rng,size,Math.floor(rng()*4));}
  }
  const mat=new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:.91,metalness:0,alphaTest:near?.29:.24,transparent:false,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vicCrownW;').replace('#include <project_vertex>','#include <project_vertex>\nvicCrownW=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vicCrownW;').replace('#include <tonemapping_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.56,.68,.72),1.-exp(-distance(cameraPosition,vicCrownW)*.000022));\n#include <tonemapping_fragment>');
  };mat.customProgramCacheKey=()=>'victoria-original-leaf-on-v1';
  const m=new T.Mesh(b.geometry(),mat);m.name='Victoria · dated leaf-on group '+(near?'close':'distance');m.userData.barkVertexCount=bark;return m;
 }
 const a=tier(true),z=tier(false);const lod=new T.LOD();lod.name='Victoria · surveyed summer crown envelope';lod.addLevel(a,0).addLevel(z,375,.08).addLevel(new T.Group(),1400,.08);return lod;
}
