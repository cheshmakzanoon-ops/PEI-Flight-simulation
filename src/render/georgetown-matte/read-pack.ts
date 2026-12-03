/** Decode the optional opaque Georgetown wall geometry. */
const n=876,wireBytes=16+n*11*4;
const dimensions={position:3,normal:3,color:3,uv:2} as const;
type K=keyof typeof dimensions;
type ReadLanes=Readonly<Record<K,Float32Array>>;
const who=(x:Uint8Array)=>Array.from(x,b=>b.toString(16).padStart(2,'0')).join('');
export async function decodeMatteGeorgetown(input:ArrayBufferView,expected:string,signal?:AbortSignal):Promise<ReadLanes|undefined>{
 if(signal?.aborted||!globalThis.crypto?.subtle||!ArrayBuffer.isView(input)||input.byteLength!==wireBytes||!/^[0-9a-f]{64}$/.test(expected))return;
 // Do not hold caller-controlled bytes over a digest/semantic boundary.
 const bytes=new Uint8Array(input.buffer,input.byteOffset,input.byteLength).slice();
 const h=new DataView(bytes.buffer);
 if(h.getUint32(0,false)!==0x47544631||h.getUint16(4,true)!==1||h.getUint16(6,true)!==n||
  h.getUint16(8,true)!==4||h.getUint16(10,true)!==11||h.getUint32(12,true)!==wireBytes-16)return;
 try{
  if(who(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))!==expected||signal?.aborted)return;
  // Pack is explicitly little endian. Preserve signed zeros across all cases.
  const result={} as Record<K,Float32Array>;let after=16;
  for(const k of Object.keys(dimensions) as K[]){
   const out=new Float32Array(n*dimensions[k]);
   for(let i=0;i<out.length;i++,after+=4){
    const val=h.getFloat32(after,true);
    if(!Number.isFinite(val)||k==='color'&&(val<0||val>1))return;
    out[i]=val;
   }
   result[k]=out;
  }
  if(after!==bytes.length||signal?.aborted)return;
  return Object.freeze(result);
 }catch{return;}
}
