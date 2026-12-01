/** One optional intake of the exact already published composed wall+roof
 * bank. No runtime hashing and no ownership of the house/terrain shaders. */
import {BufferAttribute,FloatType,StaticDrawUsage,type BufferGeometry}from 'three';
import {V5} from '../../souris-harbour-relief/pins.ts';
const fields={position:3,normal:3,color:3,uv:2,topFlag:1,facadeStyle:1,homeFinish:4}as const;
const keys=Object.keys(fields)as (keyof typeof fields)[];
const plain=(g:BufferGeometry)=>!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
 g.getIndirect()===null&&!g.morphTargetsRelative&&!Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).length===keys.length;
const sha=async (a:BufferAttribute)=>{
 const v=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength).slice();
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',v));
 return Array.from(hash,k=>k.toString(16).padStart(2,'0')).join('');
};
export async function verifiedRoofPrefix(g:BufferGeometry,prepared:()=>boolean){
 if(!globalThis.crypto?.subtle||!prepared()||!plain(g))return;
 const E=g.index,box=g.boundingBox,sphere=g.boundingSphere;
 if(!E||!(E.array instanceof Uint16Array)||E.count!==V5.oldDraw||E.itemSize!==1||E.normalized||
    E.usage!==StaticDrawUsage||E.gpuType!==FloatType||!box||!sphere)return;
 const e=E.array,ev=E.version;
 const a=keys.map(k=>{
  const v=g.getAttribute(k);
  if(!(v instanceof BufferAttribute)||v.count!==V5.original||v.itemSize!==fields[k]||v.gpuType!==FloatType||v.normalized||
     v.usage!==StaticDrawUsage||!(k==='facadeStyle'?v.array instanceof Uint8Array:v.array instanceof Float32Array))return;
  return {k,v,a:v.array,version:v.version};
 });
 if(a.some(d=>!d))return;
 const stamp=()=>plain(g)&&g.index===E&&E.array===e&&E.version===ev&&g.boundingBox===box&&g.boundingSphere===sphere&&
  a.every(w=>!!w&&g.getAttribute(w.k)===w.v&&w.v.array===w.a&&w.v.version===w.version&&
   w.v.count===V5.original&&w.v.itemSize===fields[w.k]&&w.v.usage===StaticDrawUsage&&!w.v.normalized&&w.v.gpuType===FloatType);
 const [i,...bank]=await Promise.all([sha(E),...a.map(w=>sha(w!.v))]);
 if(!prepared()||!stamp()||i!==V5.parts.index.old||bank.some((b,i)=>V5.parts[keys[i]].old!==b))return;
 return stamp;
}
