/** Detached material qualification. A native draw must still attest the same G lanes. */
import {BufferGeometry,BufferAttribute,FloatType,InstancedBufferAttribute,StaticDrawUsage} from 'three';
import {G_PINS,G_MODEL} from './ground-bind-pins.ts';
type Lane=keyof typeof G_PINS;
const L=[['position',Float32Array,12769,3],['uv',Float32Array,12769,2],['E',Uint16Array,75264,1]] as const;
const bytes=(x:ArrayBufferView)=>new Uint8Array(x.buffer,x.byteOffset,x.byteLength);
const equal=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const digest=async(x:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),b=>b.toString(16).padStart(2,'0')).join('');
export async function signGroundBind(g:BufferGeometry,m:()=>readonly number[],signal:AbortSignal){
 const scope=()=>{
  if(signal.aborted||g.getIndirect()||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;
  const d=m();return d.length===16&&G_MODEL.every((v,i)=>Object.is(v,d[i]));
 };
 const lane=(k:Lane)=>k==='E'?g.getIndex():g.getAttribute(k);
 const abi=(a:unknown,[k,T,n,w]:typeof L[number]):a is BufferAttribute=>a instanceof BufferAttribute&&!(a instanceof InstancedBufferAttribute)&&
  a.array instanceof T&&!a.normalized&&a.itemSize===w&&a.count===n&&a.gpuType===FloatType&&a.usage===StaticDrawUsage&&
  a.array.byteLength===G_PINS[k].bytes;
 if(!scope())return;
 const load=L.map(key=>{
  const a=lane(key[0]);return abi(a,key)?{key,a,data:a.array,version:a.version,signed:bytes(a.array).slice()}:undefined;
 });
 if(!load.every(x=>x!==undefined))return;
 let physicallySigned:Uint8Array<ArrayBuffer>[]|undefined=load.map(o=>o.signed);
 const refs=load.map(({key,a,data,version})=>({key,a,data,version}));
 const ready=()=>scope()&&refs.every(({key,a,data,version})=>a===lane(key[0])&&abi(a,key)&&a.array===data&&a.version===version);
 const validate=()=>ready()&&physicallySigned!==undefined&&refs.every(({data},i)=>equal(physicallySigned![i],bytes(data)));
 const h=await Promise.all(physicallySigned.map(digest));
 if(!validate()||h.some((x,i)=>x!==G_PINS[L[i][0]].sha))return;
 return {ready,validate,seal(){if(!validate())return false;physicallySigned=undefined;return true;}};
}
