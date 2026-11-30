/** Structural wall-only derivative. Deliberately never attaches to existing owners. */
import {BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,Uint16BufferAttribute,Vector3,Matrix4,FrontSide} from 'three';
import {finishSouris} from './specimen.ts';
import {SHELL as S} from './exact-shell.generated.ts';
import {toe,cap,EDGES,TOP,rel} from './shell.ts';
const SIDES=[4] as const;
const DROP=[3525,3531]as const;
const OMIT_OLD=[6957,7005]as const;
const sourceRows=34_251;
function need(x:unknown,s:string):asserts x{if(!x)throw Error(s);}
const bytes=(u:Uint8Array)=>Uint8Array.from(u);
const equal=async(x:Uint8Array,h:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(x))),v=>v.toString(16).padStart(2,'0')).join('')===h;

export async function authorPartialWall(old:{position:Uint8Array;index:Uint8Array;roof:Uint8Array}){
 const p=bytes(old.position),e=bytes(old.index),r=bytes(old.roof);
 need(new Uint8Array(new Uint16Array([1]).buffer)[0]===1&&p.byteLength===sourceRows*12&&e.byteLength===34203*2&&r.byteLength===sourceRows*4&&
  await equal(p,S.signedNativePosition)&&await equal(e,S.signedNativeIndex)&&await equal(r,S.sourceLaneSHA256.topFlag),'wrong literal original virtual payload');
 const P=new Float32Array(p.buffer),E=new Uint16Array(e.buffer),R=new Float32Array(r.buffer);
 need(E.every((v,i)=>v===(i<OMIT_OLD[0]?i:i+48))&&R.slice(...DROP).every(x=>x===0)&&
  R.slice(...S.roofSpan).every(x=>x===1),'unexpected current Crockett exclusion or top tag');
 const start=S.wallSpan[0];
 const p0=(i:number)=>new Vector3().fromArray(P,i*3);
 const toeY=Math.min(...EDGES.map(w=>p0(start+w.i*6).y));
 const a=p0(start+4*6+5),b=p0(start+4*6);
 const len=Math.hypot(b.x-a.x,b.z-a.z),u=(b.x-a.x)/len,v=(b.z-a.z)/len;
 const tileFromArt=new Matrix4().set(u,0,-v,a.x,0,1,0,toeY,v,0,u,a.z,0,0,0,1);
 need(Number.isFinite(len)&&Math.abs(tileFromArt.determinant()-1)<1e-12,'not exact proper rigid wall transform');
 for(const i of EDGES.map(x=>x.i)){
  const j=(i+1)%EDGES.length,points=[toe(i),cap(i),cap(j),toe(i),cap(j),toe(j)];
  for(let t=0;t<6;t++){
   const oldPoint=new Vector3().fromArray(P,(start+i*6+t)*3),local=new Vector3(...points[t]).applyMatrix4(tileFromArt);
   need(local.distanceTo(oldPoint)<3e-6,'signed old wall diverges from rigid translation');
  }
 }
 S.roofTri.forEach((tri,i)=>tri.forEach((j,k)=>{
  need(new Vector3(...cap(j)).applyMatrix4(tileFromArt).distanceTo(p0(S.roofSpan[0]+i*3+k))<3e-6,'signed retained roof transform drift');
 }));
 const oldE=E.filter(v=>v<DROP[0]||v>=DROP[1]);
 need(oldE.length===34197&&oldE.includes(S.roofSpan[0])&&oldE.includes(S.roofSpan[1]-1)&&
  !oldE.some(v=>(v>=OMIT_OLD[0]&&v<OMIT_OLD[1])||(v>=DROP[0]&&v<DROP[1])),
  'wrong survivor order or protected cap/neighbor omission');
 const sculpture=finishSouris(false,SIDES),mesh=sculpture.mesh,g=mesh.geometry;
 let out:BufferGeometry|undefined, material:MeshStandardMaterial|undefined;
 try{
  const N=g.getAttribute('normal'),C=g.getAttribute('color'),AP=g.getAttribute('position');
  need(AP.count>0&&AP.count%3===0&&!g.index&&N.count===AP.count&&C.count===AP.count,'wrong detached sculptured area');
  const color=new Float32Array(C.count*3),rough=new Float32Array(C.count),names:string[]=[];
  let end=0;
  for(const batch of g.groups){
   const slot=batch.materialIndex;
   need(slot!==undefined&&slot!==1&&slot!==2&&batch.start===end,'roof, underside or overlapping material range leaked');
   const base=(mesh.material as MeshStandardMaterial[])[slot];
   need(base&&base.opacity===1&&!base.transparent&&!base.map&&base.depthTest&&base.depthWrite,'derived palette must be opaque with no texture');
   end+=batch.count;names.push(base.name);
   for(let i=batch.start;i<end;i++){
    color.set([base.color.r*C.getX(i),base.color.g*C.getY(i),base.color.b*C.getZ(i)],i*3);
    rough[i]=base.roughness;
   }
  }
  const xyz=new Float32Array(AP.array as Float32Array),normals=new Float32Array(N.array as Float32Array);
  need(end===AP.count&&xyz.every(Number.isFinite)&&normals.every(Number.isFinite)&&color.every(x=>Number.isFinite(x)&&x>=0)&&rough.every(x=>x>=.2&&x<=1),'bad opaque skin lane');
  const edge=EDGES[4],w=edge.length;
  const triples=(i:number)=>rel(edge,[xyz[i*3],xyz[i*3+1],xyz[i*3+2]]);
  const sameValue=(x:number,q:number)=>Math.abs(x-q)<3e-6;
  const ranges=[[] as number[][],[] as number[][],[] as number[][],[] as number[][]];
  for(let i=0;i<AP.count;i+=3)for(let j=0;j<3;j++){
   const a=triples(i+j),b=triples(i+(j+1)%3);
   if(![a[2],b[2]].every(x=>sameValue(x,0)))continue;
   for(const [n,chosen]of [
    [0,sameValue(a[1],TOP)&&sameValue(b[1],TOP)],
    [1,sameValue(a[1],edge.toe(a[0]))&&sameValue(b[1],edge.toe(b[0]))],
    [2,sameValue(a[0],0)&&sameValue(b[0],0)],
    [3,sameValue(a[0],w)&&sameValue(b[0],w)],
   ]as const){
    if(chosen)ranges[n].push([a[n<2?0:1],b[n<2?0:1]].sort((x,y)=>x-y));
   }
  }
  const eLimits=[[0,w],[0,w],[edge.toe(0),TOP],[edge.toe(w),TOP]];
  const perimeter=ranges.map((r,i)=>{
   const [lo,hi]=eLimits[i];let end=lo,gap=0;
   need(r.length>0,'uncovered exact wall terminal edge');
   for(const [a,b]of r.sort((p,q)=>p[0]-q[0])){
    if(a>end)gap=Math.max(gap,a-end);
    end=Math.max(end,b);
   }
   gap=Math.max(gap,hi-end);
   need(gap<3e-6,'signed supported wall boundary has a gap');
   return {numberOfSegments:r.length,maxModeledGapM:gap};
  });
  out=new BufferGeometry();
  out.setAttribute('position',new Float32BufferAttribute(xyz,3));out.setAttribute('normal',new Float32BufferAttribute(normals,3));
  out.setAttribute('color',new Float32BufferAttribute(color,3));out.setAttribute('sourisRoughness',new Float32BufferAttribute(rough,1));
  out.computeBoundingBox();out.computeBoundingSphere();
  material=new MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:FrontSide,transparent:false,depthTest:true,depthWrite:true});
  material.name='Souris harbor-wall selective art, unmounted single opaque draw';
  material.customProgramCacheKey=()=> 'pei-souris-50-harbor-walls-physical-rgh-v1';
  material.onBeforeCompile=shader=>{
   need(!shader.vertexShader.includes('sourisMatRgh')&&!shader.fragmentShader.includes('sourisMatRgh'),'already patched shader is not original');
   const patch=(s:string,marker:string,code:string)=>{
    need(s.split(marker).length===2,'Three native retained shader anchor missing');return s.replace(marker,marker+'\n'+code);
   };
   shader.vertexShader=patch(shader.vertexShader,'#include <common>','attribute float sourisRoughness; varying float sourisMatRgh;');
   shader.vertexShader=patch(shader.vertexShader,'#include <begin_vertex>','sourisMatRgh=sourisRoughness;');
   shader.fragmentShader=patch(shader.fragmentShader,'#include <common>','varying float sourisMatRgh;');
   shader.fragmentShader=patch(shader.fragmentShader,'#include <roughnessmap_fragment>','roughnessFactor=sourisMatRgh;');
  };
  return {tileFromArt,geometry:out,material,complement:new Uint16BufferAttribute(oldE,1),
   report:{scope:'Detached harbor-wall geometry. No surveyed windows, live receiver, shader or optics.',
    tileFromArt:tileFromArt.toArray(),retired:DROP,retainedRoof:S.roofSpan,existingCrockettExclusion:OMIT_OLD,vertices:AP.count,triangles:AP.count/3,
    coveredOriginalPerimeter:perimeter,derivedMaterialGroups:names,drawGoal:1,onlySides:SIDES,parts:sculpture.pads.map(x=>({side:x.side,kind:x.kind,maxOut:Math.max(0,...x.z)}))}};
 }catch(x){out?.dispose();material?.dispose();throw x;}finally{sculpture.dispose();}
}
