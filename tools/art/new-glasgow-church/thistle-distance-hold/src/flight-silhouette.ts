/** Detached geometry only. No world/site/streaming or auto selector; actual flight uses original map. */
import * as T from 'three';
import {makeChurchDetached} from '../church-source/church-core.ts';
import pack from './flight-silhouette.generated.json' with {type:'json'};
const removed=['forged stem','independent paired scrolls','thistle foliage stem','forged leaf silhouettes',
 'closed thistle leaf edges','thistle flower','thistle flower tip','thistle socket closure'] as const;
const lanes=[['position',3],['normal',3],['uv',2],['churchRole',1]] as const;
const degenerateCap=1e-22;
export const ATTACHED_SOURCE_PREFIX=15552; // original church 15,072 + original socket and shaft 480
export const FINIAL_TRIANGLE_BUDGET=720;
export const LOD_FINIAL_TRIANGLES=716;
export const LOD_SAMPLE_MAX_FINIAL_HEIGHT_PX=9;
function getLiteralFloats(base64:string,n:number){
 const bytes=Uint8Array.from(atob(base64),b=>b.charCodeAt(0));
 if(bytes.length!==n*4)throw Error('Invalid exact seat attribute size');
 const d=new DataView(bytes.buffer);
 return Float32Array.from({length:n},(_,i)=>d.getFloat32(i*4,true));
}
function sameBounds(g:T.BufferGeometry,next:number[][]){
 g.computeBoundingBox();
 const b=g.boundingBox!;
 return [b.min.x,b.min.y,b.min.z].every((f,i)=>Object.is(f,next[i][0]))&&
 [b.max.x,b.max.y,b.max.z].every((f,i)=>Object.is(f,next[i][1]));
}
export function makeChurchFlightSilhouette(){
 if(T.REVISION!==pack.revision||pack.schema!==1||
    pack.bodyWords+pack.seatWords!==ATTACHED_SOURCE_PREFIX||
    pack.ornamentTriangles!==LOD_FINIAL_TRIANGLES||pack.ornamentTriangles>FINIAL_TRIANGLE_BUDGET)
  throw Error('Detached model package does not match the fixed r187 source');
 const base=makeChurchDetached(),g=base.geometry,O=g.getAttribute('position'),all=O.count,mask=new Uint8Array(all);
 const out=new T.BufferGeometry();
 try{
  for(const k of removed){
   const runs=base.runs[k];if(!runs?.length)throw Error('Changed detached original role '+k);
   for(const [i,j]of runs){
    if(i%3||j%3||i<0||j>all||i>=j||mask.subarray(i,j).some(Boolean))throw Error('Unrecognized original ornament range');
    mask.fill(1,i,j);
   }
  }
  const retained=all-mask.reduce((a,b)=>a+b,0),added=LOD_FINIAL_TRIANGLES*3;
  if(retained!==pack.bodyWords||g.index||g.groups.length)throw Error('Changed original one-draw mesh');
  const attr=Object.fromEntries(lanes.map(([k,w])=>{
   const orig=g.getAttribute(k);
   if(orig.normalized||orig.itemSize!==w||!(orig.array instanceof Float32Array)||orig.count!==all)
    throw Error('Changed original attribute '+k);
   const data=new Float32Array(w*(retained+added));
   let t=0;
   for(let i=0;i<all;i++)if(mask[i]===0)for(let j=0;j<w;j++)data[t++]=orig.array[i*w+j];
   if(t!==retained*w)throw Error('Unexpected retained prefix size '+k);
   data.set(getLiteralFloats(pack.seat[k],pack.seatWords*w),t);
   return [k,data];
  })) as Record<typeof lanes[number][0],Float32Array>;
  let cursor=ATTACHED_SOURCE_PREFIX;
  const extrema=Array.from({length:3},()=>[Infinity,-Infinity]);
  const q=new T.Vector3(),r=new T.Vector3(),s=new T.Vector3(),n=new T.Vector3(),d=new T.Vector3();
  const parts:Record<string,number>={'forged socket (literal original)':80,'chamfered shaft (literal original)':80};
  for(const b of pack.parts){
   if(b.positions.length%3||b.indices.length%3||parts[b.name])throw Error('Malformed isolated shell');
   for(let i=0;i<b.indices.length;i+=3){
    const e=b.indices.slice(i,i+3);
    if(e.some(k=>!Number.isInteger(k)||k<0||k>=b.positions.length/3)||new Set(e).size!==3)throw Error('Invalid donor index');
    const [a,l,k]=e.map(m=>b.positions.slice(m*3,m*3+3));
    q.fromArray(a);r.fromArray(l);s.fromArray(k);
    n.subVectors(r,q).cross(d.subVectors(s,q));
    if(n.lengthSq()<=degenerateCap)throw Error('Closed original shell collapsed in the far mesh');
    n.normalize();
    for(const v of [a,l,k]){
     if(v.some(x=>!Number.isFinite(x)||!Object.is(x,Math.fround(x))))throw Error('Expected exact finite donor Float32 point');
     attr.position.set(v,cursor*3);attr.normal.set(n.toArray(),cursor*3);
     attr.uv.set(v.slice(0,2),cursor*2);
     attr.churchRole[cursor]=7; // cheap existing opaque iron role, no fabricated transparency or imagery
     cursor++;
    }
   }
   parts[b.name]=b.indices.length/3;
  }
  if(cursor!==retained+added)throw Error('Detached budget/count mismatch');
  for(let i=retained;i<cursor;i++)for(let j=0;j<3;j++){
   const f=attr.position[3*i+j], e=extrema[j];
   e[0]=Math.min(e[0],f);e[1]=Math.max(e[1],f);
  }
  if(!extrema.every((x,j)=>x.every((p,k)=>Object.is(p,pack.exactBounds[j][k]))))
   throw Error('Original finial size changed');
  for(const [name,w]of lanes)out.setAttribute(name,new T.BufferAttribute(attr[name],w));
  g.computeBoundingBox();
  const b=g.boundingBox!, oldBounds=[b.min.toArray(),b.max.toArray()];
  if(!sameBounds(out,[0,1,2].map(i=>[oldBounds[0][i],oldBounds[1][i]])))throw Error('Detached whole model bounds changed');
  out.computeBoundingSphere();
  base.mesh.geometry=out;g.dispose();
  // Keep the complete accepted forged shader and all stock uniforms/settings. Only new faces borrow
  // its already present cheap role 7.00, so the literal .25 socket+shaft continue their exact finish.
  base.material.fragmentShader=pack.exactCloseFragment;
  base.material.needsUpdate=true;
  base.mesh.name='New Glasgow • historical wrought thistle, detached far-silhouette study';
  return {mesh:base.mesh,material:base.material,geometry:out,retained,added,unchangedPrefix:ATTACHED_SOURCE_PREFIX,
    parts,dispose(){out.dispose();base.material.dispose();}};
 }catch(e){out.dispose();base.dispose();throw e;}
}
