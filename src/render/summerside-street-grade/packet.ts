/** Bounded local geometry packet; no map server or general data loader. */
import {SUMMER}from './source.ts';
type Streams={P:Float32Array;N:Float32Array;C:Float32Array;roadSurface:Int8Array;crossingSlot:Uint8Array};
const spec=SUMMER.quad;
const sha=async(x:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),b=>b.toString(16).padStart(2,'0')).join('');
export async function readExactSummerGrade(blob:Uint8Array<ArrayBuffer>):Promise<Streams|undefined>{
 if(typeof DecompressionStream==='undefined'||!globalThis.crypto?.subtle||blob.length!==spec.packedBytes||await sha(blob)!==spec.packedSha)return;
 const reader=new Blob([blob]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),raw=new Uint8Array(spec.rawBytes);
 let at=0;
 try{for(;;){
  const q=await reader.read();if(q.done)break;
  if(at+q.value.length>raw.length){await reader.cancel();return;}
  raw.set(q.value,at);at+=q.value.length;
 }}catch{return;}finally{reader.releaseLock();}
 if(at!==raw.length||await sha(raw)!==spec.rawSha||new TextDecoder().decode(raw.subarray(0,8))!=='PEIOS529')return;
 const v=new DataView(raw.buffer);
 if(v.getUint32(8,true)!==SUMMER.geometry.replacementRows||v.getUint32(12,true)!==5)return;
 let pos=16;
 const streams={};
 for(const row of spec.parts){
  if(pos!==row.start||pos+row.bytes>raw.length)return;
  const b=raw.slice(pos,pos+row.bytes);pos+=row.bytes;
  if(await sha(b)!==row.sha)return;
  Object.assign(streams,{[row.name]:row.name==='roadSurface'?new Int8Array(b.buffer):
    row.name==='crossingSlot'?b:new Float32Array(b.buffer)});
 }
 return pos===raw.length?streams as Streams:undefined;
}
