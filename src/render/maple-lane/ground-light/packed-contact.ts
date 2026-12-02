import {ClampToEdgeWrapping,DataTexture,LinearFilter,NoColorSpace,RGFormat,UnsignedByteType} from 'three';
import {PLAN,sha} from './ground-contract.ts';

const [W,H]=PLAN.size;
/** Independent packet shape checks are also used after fully authenticated
 * decode; they never authorize a different source atlas. */
export function exactContactWords(x:Uint8Array){
 if(x.byteLength!==PLAN.bytes)return false;
 const n=[0,0],peak=[0,0];
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)for(let k=0;k<2;k++){
  const q=x[2*(j*W+i)+k];
  if(!q)continue;
  if(j===0||j===H-1||i===0||i===W-1)return false;
  ++n[k];peak[k]=Math.max(peak[k],q);
 }
 return PLAN.nonzero.every((p,i)=>p===n[i]&&PLAN.max[i]===peak[i]);
}
/** This helper is size-bounded independent of a valid hash, even if gzip is
 * malformed/overlong. It is not a route loader and has no file/network access. */
export async function boundedInflate(input:ArrayBuffer,expected:number,signal:AbortSignal){
 if(!(input instanceof ArrayBuffer)||!input.byteLength||input.byteLength>PLAN.packedBytes||
  !Number.isInteger(expected)||expected<=0||expected>PLAN.bytes||signal.aborted||
  typeof DecompressionStream!=='function'||typeof Blob!=='function')return;
 const output=new Uint8Array(expected);
 let reader:ReadableStreamDefaultReader<Uint8Array>|undefined,abort:()=>void=()=>{};
 try{
  reader=new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const locked=reader;
  abort=()=>{void locked.cancel().catch(()=>{});};
  signal.addEventListener('abort',abort,{once:true});
  if(signal.aborted)return;
  let offset=0;
  for(;;){
   const part=await locked.read();
   if(signal.aborted)return;
   if(part.done)return offset===expected?output.buffer:undefined;
   if(!part.value?.byteLength||offset+part.value.byteLength>expected)return;
   output.set(part.value,offset);offset+=part.value.byteLength;
  }
 }catch{return;}
 finally{signal.removeEventListener('abort',abort);if(reader){void reader.cancel().catch(()=>{});reader.releaseLock();}}
}
export async function readPackedMapleContact(candidate:ArrayBuffer|Uint8Array,signal:AbortSignal){
 if(!globalThis.crypto?.subtle||signal.aborted)return;
 // Private bounded snapshot: no SharedArrayBuffer, no retaining caller bytes,
 // and never publish a partially validated or just-decompressed result.
 const bytes=candidate instanceof ArrayBuffer?new Uint8Array(candidate):candidate;
 if(!(bytes instanceof Uint8Array)||!(bytes.buffer instanceof ArrayBuffer)||bytes.byteLength!==PLAN.packedBytes||
  bytes[0]!==0x1f||bytes[1]!==0x8b||bytes[2]!==8)return;
 try{
  const wire=new Uint8Array(bytes.byteLength);wire.set(bytes);
  if(await sha(wire.buffer)!==PLAN.packedSHA||signal.aborted)return;
  const decoded=await boundedInflate(wire.buffer,PLAN.bytes,signal);
  if(!decoded||signal.aborted||await sha(decoded)!==PLAN.sha||signal.aborted||!exactContactWords(new Uint8Array(decoded)))return;
  return new Uint8Array(decoded);
 }catch{return;}
}
/** Importing the module creates no WebGL resources. This private offline
 * allocation is data-only and does not prepare, link, or mount a material. */
export async function makeDetachedMapleContactTexture(packed:ArrayBuffer|Uint8Array,signal:AbortSignal){
 const rgba=await readPackedMapleContact(packed,signal);
 if(!rgba||signal.aborted)return;
 const t=new DataTexture(rgba,W,H,RGFormat,UnsignedByteType);
 t.name='Maple N112 · signed dry contact illumination';
 t.flipY=false;t.generateMipmaps=false;t.unpackAlignment=1;t.colorSpace=NoColorSpace;
 t.minFilter=t.magFilter=LinearFilter;t.wrapS=t.wrapT=ClampToEdgeWrapping;t.needsUpdate=true;
 let live=true;
 const image=t.image,src=t.source,version=t.version,fingerprint=rgba.slice();
 const liveNow=()=>live&&!signal.aborted&&t.image===image&&t.source===src&&t.version===version&&image.data===rgba&&image.width===W&&image.height===H&&
  t.format===RGFormat&&t.type===UnsignedByteType&&!t.flipY&&!t.generateMipmaps&&t.unpackAlignment===1&&t.colorSpace===NoColorSpace&&
  t.minFilter===LinearFilter&&t.magFilter===LinearFilter&&t.wrapS===ClampToEdgeWrapping&&t.wrapT===ClampToEdgeWrapping;
 return {texture:t, live:liveNow, exactDuringColdIntake:()=>liveNow()&&fingerprint.every((x,i)=>x===rgba[i]),
  dispose(){if(live){live=false;t.dispose();}}};
}
