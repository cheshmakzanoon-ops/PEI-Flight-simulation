import {BufferAttribute,BufferGeometry,Material,ShaderMaterial,Vector2,type Mesh} from 'three';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';
import {roofFinishGLSL} from './roof-material.ts';
const S=Object.freeze({
 V:'83fc669d8164768e4dc1af5c2e75386baf6805d44a30ae52ccc55695112603f4',
 F:'d6cba80be7259c18b69242d5be170a5cad36bf1659166065ace143f7d9046c0b',
 p:'147766e2211c88bfcfbf2ffccbbb652b2ae8031adf9a249847658ec25723cacd',
 top:'5ccbd1960a79bb3063f462165e58d6f1bc31f6e2c51cb422b7e17543fb5cf5bc',
 e:'bea4766fb41c969cafbef8ba60b810f4705cbfac41e51f4731e2a47a303870af',
 wire:'a7ee1263f0c19b2b570f24cf1874c0e882b895d778ad63ab3939d8adcaca7d55',
});
const vertex='void main(){townWall=townWallFit*.01;vec4 p=modelMatrix*vec4(position,1.);';
const fragment='float mist=1.-exp(-d*.000022);gl_FragColor=vec4(mix(c,vec3(.56,.68,.72),mist),1.);';
const exact=(s:string,t:string)=>s.split(t).length===2;
const toBytes=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const h=async (a:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(a))),n=>n.toString(16).padStart(2,'0')).join('');
const loc=Object.freeze({lo:3537,hi:3549,vertices:34251});
type RMesh=Mesh<BufferGeometry,ShaderMaterial>;
export function conservativeRoofSeat(g:BufferGeometry){
 // Radius/silhouette are unchanged; q remains the exact triangle owner.
 const e=g.index;
 return !g.indirect&&!!e&&e.count===34197&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
  !g.groups.length&&!Object.keys(g.morphAttributes).length&&!g.getAttribute('peiRoofStockMark');
}
export async function prepareExactRoofFork(g:BufferGeometry,original:ShaderMaterial,wire:ArrayBuffer){
 if(!conservativeRoofSeat(g)||original.onBeforeCompile!==Material.prototype.onBeforeCompile||
    original.customProgramCacheKey!==Material.prototype.customProgramCacheKey||original.opacity!==1||
    original.transparent||!original.vertexColors||!original.depthWrite||!original.depthTest||wire.byteLength!==16254||
    !exact(original.vertexShader,vertex)||!exact(original.fragmentShader,fragment)||
    !exact(original.vertexShader,'#include <common>')||!exact(original.fragmentShader,'#include <common>'))return;
 const t=g.getAttribute('topFlag'),p=g.getAttribute('position'),e=g.index;
 if(!(t instanceof BufferAttribute)||!(p instanceof BufferAttribute)||!(e instanceof BufferAttribute)||
    !(p.array instanceof Float32Array)||!(t.array instanceof Float32Array)||!(e.array instanceof Uint16Array)||
    p.count!==loc.vertices||t.count!==loc.vertices||p.itemSize!==3||t.itemSize!==1||
    e.itemSize!==1||e.normalized||p.normalized||t.normalized)return;
 const native=[p,t,e],ver=native.map(a=>a.version),arrays=native.map(a=>a.array);
 const g0=Object.entries(g.attributes),vs=original.vertexShader,fs=original.fragmentShader;
 const ras=()=>[original.vertexColors,original.opacity,original.side,original.transparent,original.depthWrite,original.depthTest,
  original.depthFunc,original.onBeforeCompile,original.customProgramCacheKey,original.alphaTest,original.blending,
  original.colorWrite,original.wireframe,original.polygonOffset,original.version];
 const want=ras();
 const isOriginal=()=>g.index===e&&original.vertexShader===vs&&original.fragmentShader===fs&&conservativeRoofSeat(g)&&
  Object.keys(g.attributes).length===g0.length&&g0.every(([k,a])=>g.getAttribute(k)===a)&&
  native.every((a,j)=>a.array===arrays[j]&&a.version===ver[j])&&ras().every((v,i)=>Object.is(v,want[i]));
 const enc=new TextEncoder();
 const hashes=await Promise.all([h(enc.encode(vs)),h(enc.encode(fs)),h(toBytes(p.array)),h(toBytes(t.array)),h(toBytes(e.array)),h(new Uint8Array(wire))]);
 if(!hashes.every((v,i)=>v===Object.values(S)[i])||!isOriginal())return;
 if(!e.array.slice(loc.lo-6,loc.hi-6).every((v,i)=>v===loc.lo+i)||
    !t.array.slice(loc.lo,loc.hi).every(v=>v===1))return;
 const roofTag=new Uint8Array(loc.vertices);roofTag.fill(1,loc.lo,loc.hi);
 const roofMark=new BufferAttribute(roofTag,1,false),geometry=new BufferGeometry();
 for(const [k,a] of g0)geometry.setAttribute(k,a);
 geometry.setAttribute('peiRoofStockMark',roofMark);geometry.setIndex(e);
 geometry.boundingBox=g.boundingBox;geometry.boundingSphere=g.boundingSphere;
 const oldOrigin=new Vector2(p.array[3525*3],p.array[3525*3+2]);
 const oldAxis=new Vector2(p.array[3527*3]-oldOrigin.x,p.array[3527*3+2]-oldOrigin.y).normalize();
 const pos=Array.from({length:12},(_,j)=>{
  const z=3*(loc.lo+j),a=new Vector2(p.array[z],p.array[z+2]).sub(oldOrigin);
  return new Vector2(a.dot(oldAxis),-a.x*oldAxis.y+a.y*oldAxis.x);
 });
 const count=new Map<string,{a:Vector2,b:Vector2,count:number}>();
 for(let i=0;i<12;i+=3)for(let j=0;j<3;j++){
  const a=pos[i+j],b=pos[i+(j+1)%3],key=[a.toArray().join(','),b.toArray().join(',')].sort().join('|');
  const old=count.get(key);if(old)old.count++;else count.set(key,{a,b,count:1});
 }
 const edge=[...count.values()].filter(x=>x.count===1);
 if(edge.length!==6||Array.from(count.values()).some(x=>x.count>2)){for(const[k]of g0)geometry.deleteAttribute(k);geometry.setIndex(null);geometry.dispose();return;}
 const strength={value:0};
 const material=forkLiveShaderUniforms(original,{
   peiRoofOrigin:{value:oldOrigin},peiRoofAxis:{value:oldAxis},
   peiRoofEdgeA:{value:edge.map(x=>x.a)},peiRoofEdgeB:{value:edge.map(x=>x.b)},peiRoofStrength:strength});
 material.vertexShader=vs.replace('#include <common>',`#include <common>
  uniform vec2 peiRoofOrigin,peiRoofAxis;
  attribute float peiRoofStockMark;varying float peiRoofMark;
  varying vec2 peiRoofUV;`).replace(vertex,`${vertex}
   vec2 roofLocal=position.xz-peiRoofOrigin;
   peiRoofUV=vec2(dot(roofLocal,peiRoofAxis),dot(roofLocal,vec2(-peiRoofAxis.y,peiRoofAxis.x)));
   peiRoofMark=peiRoofStockMark;`);
 material.fragmentShader=fs.replace('#include <common>',`#include <common>
  varying float peiRoofMark;varying vec2 peiRoofUV;
  uniform float peiRoofStrength;uniform vec2 peiRoofEdgeA[6],peiRoofEdgeB[6];\n${roofFinishGLSL}`).replace(fragment,`
  vec2 roofDX=dFdx(peiRoofUV),roofDY=dFdy(peiRoofUV);
  if(peiRoofMark>.5&&peiRoofStrength>.5)c*=peiExactRoofTone(peiRoofUV,roofDX,roofDY);
  ${fragment}`);
 let active=false,closed=false,disposed=false;
 const free=()=>{if(disposed)return;disposed=true;
  for(const[k]of g0)geometry.deleteAttribute(k);geometry.setIndex(null);geometry.dispose();material.dispose();};
 const dispose=()=>{closed=true;if(!active)free();};
 return {geometry,material,strength,valid:()=>!closed&&!active&&isOriginal(),dispose,
  use(mesh:RMesh,paint:()=>void,level:0|1){
   if(closed||active||mesh.geometry!==g||mesh.material!==original||!isOriginal()){
     paint();return false;
   }
   mesh.geometry=geometry;mesh.material=material;strength.value=level;active=true;
   try{paint();return true;}
   finally{if(mesh.geometry===geometry)mesh.geometry=g;if(mesh.material===material)mesh.material=original;strength.value=0;active=false;if(closed)free();}
  }};
}
