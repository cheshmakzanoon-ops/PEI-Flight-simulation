import {BufferAttribute} from 'three';

type Part = Readonly<{offset:number;nBytes:number;sha:string;size:number}>;
export type Pack = Readonly<{
 wireBytes:number;rawBytes:number;gzip:string;raw:string;rows:number;
 parts:Readonly<Record<string,Part>>;
}>;
export type Tail = Readonly<Record<string,BufferAttribute | undefined>>;
export const sha=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),n=>n.toString(16).padStart(2,'0')).join('');

async function bounded(stream:ReadableStream<Uint8Array<ArrayBuffer>>,size:number){
 const bytes=new Uint8Array(size),reader=stream.getReader();
 let offset=0;
 try{
  for(;;){
   const p=await reader.read();
   if(p.done)return offset===size?bytes:undefined;
   if(offset+p.value.length>size){await reader.cancel();return;}
   bytes.set(p.value,offset);offset+=p.value.length;
  }
 }finally{reader.releaseLock();}
}

/** Accept only the signed typed tail; no trailing bytes, content transforms, or foreign origins. */
export async function decodeSignedTail(p:Uint8Array<ArrayBuffer>,plan:Pack,magic:string):Promise<Tail|undefined>{
 if(p.length!==plan.wireBytes||await sha(p)!==plan.gzip)return;
 const stream=new Blob([p]).stream().pipeThrough(new DecompressionStream('gzip'));
 const v=await bounded(stream,plan.rawBytes);
 if(!v||await sha(v)!==plan.raw||new TextDecoder().decode(v.subarray(0,8))!==magic)return;
 const d=new DataView(v.buffer);
 if(d.getUint32(8,true)!==plan.rows||d.getUint32(12,true)!==Object.keys(plan.parts).length)return;
 const tail:Record<string,BufferAttribute>={};
 let offset=16;
 for(const [name,row] of Object.entries(plan.parts)){
  if(row.offset!==offset||row.nBytes!==plan.rows*row.size*4)return;
  const data=v.slice(offset,offset+row.nBytes);offset+=row.nBytes;
  if(data.length!==row.nBytes||await sha(data)!==row.sha)return;
  const f=new Float32Array(data.buffer);
  if(!f.every(Number.isFinite))return;
  tail[name]=new BufferAttribute(f,row.size,false);
 }
 return offset===plan.rawBytes?tail:undefined;
}

export async function loadSignedTail(u:URL,plan:Pack,magic:string,signal:AbortSignal,origin:string,request:typeof fetch){
 if(signal.aborted||u.origin!==origin)return;
 const res=await request(u,{redirect:'error',credentials:'same-origin',signal});
 if(signal.aborted||!res.ok||res.redirected||res.url!==u.href||res.headers.has('Content-Encoding')||!res.body)return;
 const bytes=await bounded(res.body,plan.wireBytes);
 if(!bytes||signal.aborted)return;
 return decodeSignedTail(bytes,plan,magic);
}

/** A missing optional cohort never prevents the already proven cohort from compiling. */
export async function optionalSigned<T>(signal:AbortSignal,load:(s:AbortSignal)=>Promise<T|undefined>,ms:number){
 if(signal.aborted)return;
 const a=new AbortController();
 let timer:ReturnType<typeof setTimeout>|undefined;
 const stop=()=>a.abort();
 signal.addEventListener('abort',stop,{once:true});
 try{
  const canceled=new Promise<undefined>(resolve=>a.signal.addEventListener('abort',()=>resolve(undefined),{once:true}));
  timer=setTimeout(stop,ms);
  const result=await Promise.race([canceled,Promise.resolve().then(()=>a.signal.aborted?undefined:load(a.signal)).catch(()=>undefined)]);
  return a.signal.aborted||signal.aborted?undefined:result;
 }finally{
  if(timer!==undefined)clearTimeout(timer);
  signal.removeEventListener('abort',stop);
 }
}
