import {roadsideSuffix as pin} from './roadside-suffix-pins.ts';
type B=Uint8Array<ArrayBuffer>;
export type Bank=keyof typeof pin.parts;
const rawBanks=['position','normal','color','uv','homeFinish'] as const;
const banks=[...rawBanks,'topFlag','facadeStyle','index'] as const satisfies readonly Bank[];
const end=(s?:AbortSignal)=>s?.aborted===true;
const digest=async (bytes:B)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
 b=>b.toString(16).padStart(2,'0')).join('');
const seal=Symbol('verified roadside art');
export type RoadsideSuffix={readonly [seal]:true};
const stash=new WeakMap<RoadsideSuffix,B>();
async function readExact(body:ReadableStream<Uint8Array>|null,bytes:number,signal?:AbortSignal){
 if(!body||end(signal))return;
 const reader=body.getReader(),out=new Uint8Array(bytes);
 let offset=0,finished=false;
 const cancel=()=>{void reader.cancel().catch(()=>{});};
 signal?.addEventListener('abort',cancel,{once:true});
 try{
  while(!end(signal)){
   const packet=await reader.read();
   if(end(signal))return;
   if(packet.done){finished=true;return offset===bytes?out:undefined;}
   if(packet.value.byteLength>bytes-offset)return;
   out.set(packet.value,offset);offset+=packet.value.byteLength;
  }
 }catch{return;}
 finally{signal?.removeEventListener('abort',cancel);if(!finished)cancel();reader.releaseLock();}
}
export async function openRoadsideSuffix(transfer:B,signal?:AbortSignal){
 if(!globalThis.crypto?.subtle||transfer.byteLength!==pin.packedBytes||end(signal))return;
 try{
  const packet=transfer.slice();
  if(await digest(packet)!==pin.packedSHA||end(signal))return;
  const raw=await readExact(new Blob([packet]).stream().pipeThrough(new DecompressionStream('gzip')),pin.rawBytes,signal);
  if(!raw||await digest(raw)!==pin.rawSHA||end(signal))return;
  let offset=0;
  for(const key of rawBanks){
   const p=pin.parts[key];
   if(p.packedOffset!==offset||p.tailBytes>raw.length-offset||
     await digest(raw.subarray(offset,offset+p.tailBytes))!==p.tailSHA||end(signal))return;
   offset+=p.tailBytes;
  }
  if(offset!==raw.length)return;
  const token=Object.freeze({[seal]:true as const});stash.set(token,raw);return token;
 }catch{return;}
}
/** Fetch relative to the real eligible departure, never block incumbent V5. */
export async function loadRoadsideSuffix(base:URL,relative:string,signal:AbortSignal,request:typeof fetch=fetch){
 if(base.search!=='?departure=souris-waterfront-pass'||base.hash||base.username||base.password||
    !['http:','https:'].includes(base.protocol)||end(signal))return;
 try{
  const url=new URL(relative,base);
  if(url.origin!==base.origin||url.hash||url.search||url.username||url.password||url.href===base.href)return;
  const limited=AbortSignal.any([signal,AbortSignal.timeout(8500)]);
  const response=await request(url,{signal:limited,cache:'no-store',credentials:'same-origin',redirect:'error'});
  if(!response.ok||response.url!==url.href||end(limited))return;
  const length=response.headers.get('Content-Length');
  if(length!==null&&length!==String(pin.packedBytes))return;
  const content=await readExact(response.body,pin.packedBytes,limited);
  return content&&!end(limited)?await openRoadsideSuffix(content,limited):undefined;
 }catch{return;}
}
type Prefixes=Readonly<Record<Bank,B>>;
type BankSet=Record<Bank,B>;
/** Every output is privately allocated. No old array is modified, and no
 * partial candidate escapes if any of the eight exact old banks changed. */
export async function appendRoadsideBanks(token:RoadsideSuffix,parent:Prefixes,current:()=>boolean,signal?:AbortSignal){
 const raw=stash.get(token);
 const owned=()=>!end(signal)&&current()===true;
 if(!raw)return;
 try{
  if(!owned())return;
  const out={} as BankSet;
  for(const key of banks){
   const p=pin.parts[key],source=parent[key];
   if(source.byteLength!==p.prefixBytes||p.prefixBytes+p.tailBytes!==p.candidateBytes)return;
   const candidate=new Uint8Array(p.candidateBytes);
   candidate.set(source);
   const prefix=candidate.subarray(0,p.prefixBytes),tail=candidate.subarray(p.prefixBytes);
   if(await digest(prefix)!==p.prefixSHA||!owned())return;
   if(key==='index'){
    if(tail.byteLength!==pin.newTailRows*2)return;
    const view=new DataView(tail.buffer,tail.byteOffset,tail.byteLength);
    const previous=pin.rows-pin.newTailRows;
    for(let i=0;i<pin.newTailRows;i++)view.setUint16(i*2,previous+i,true);
   }else if(key!=='facadeStyle'&&key!=='topFlag'){
    if (!("packedOffset" in p)) return;
    tail.set(raw.subarray(p.packedOffset,p.packedOffset+p.tailBytes));
   }
   if(await digest(tail)!==p.tailSHA||await digest(candidate)!==p.candidateSHA||!owned())return;
   out[key]=candidate;
  }
  return Object.freeze(out);
 }catch{return;}
}
