export type FacadeTilePin=Readonly<{id:string;sourceTile:string;records:number;bytes:number;sha256:string}>;
export type GeometryTilePin=Readonly<{id:string;sha256:string;count:number}>;
export type ProfileRow=Readonly<{policy:1|2|3|4|5|6;bands:number;rhythm:number;palette:number;seed:number}>;
const maxRows=750,width=6,head=8;
const sha=async(b:Uint8Array<ArrayBuffer>)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const isSHA=(s:string)=>/^[0-9a-f]{64}$/.test(s);
/** Decode only one separate verified design-sidecar, never change stock
 * geometry or infer a real door, number of storeys, property use or finish.
 * Generic style-0 eligibility must still be enforced by the caller. */
export async function prepareFacadeProfileRowAccess(
 original:GeometryTilePin,pin:FacadeTilePin,blob:ArrayBuffer,signal?:AbortSignal,
){
 if(!globalThis.crypto?.subtle||signal?.aborted||!/^q[0-3]{3,12}$/.test(original.id)||pin.id!==original.id||
   !isSHA(original.sha256)||pin.sourceTile!==original.sha256||!isSHA(pin.sha256)||
   !Number.isInteger(pin.records)||pin.records!==original.count||pin.records<1||pin.records>maxRows||
   !Number.isInteger(pin.bytes)||pin.bytes!==blob.byteLength||pin.bytes<16||pin.bytes>pin.records*10+64)return;
 const signed=new Uint8Array(blob.slice(0));
 if(await sha(signed)!==pin.sha256||signal?.aborted)return;
 const len=head+pin.records*width,output=new Uint8Array(len);
 let used=0;
 const stream=new Blob([signed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 try{
  for(;;){
   if(signal?.aborted){await stream.cancel();return;}
   const next=await stream.read();if(next.done)break;
   if(used+next.value.length>len){await stream.cancel();return;}
   output.set(next.value,used);used+=next.value.length;
  }
 }catch{return;}
 finally{stream.releaseLock();}
 const v=new DataView(output.buffer);
 if(used!==len||output[0]!==80||output[1]!==70||output[2]!==80||output[3]!==49||
   v.getUint16(4,true)!==pin.records||v.getUint16(6,true)!==width)return;
 const read=(i:number)=>{
  const p=head+i*width;
  return [output[p],output[p+1],output[p+2],output[p+3],v.getUint16(p+4,true)] as const;
 };
 for(let i=0;i<pin.records;i++){
  const [policy,bands,rhythm,palette,seed]=read(i);
  if(policy===0?(bands!==0||rhythm!==0||palette!==0||seed!==0):
    (policy>6||bands<1||bands>5||rhythm<1||rhythm>8||palette>4||palette!==seed%5))return;
 }
 return Object.freeze({id:pin.id,recordCount:pin.records,sourceTile:pin.sourceTile,row:(i:number):ProfileRow|undefined=>{
  if(!Number.isInteger(i)||i<0||i>=pin.records)return;
  const [policy,bands,rhythm,palette,seed]=read(i);
  if(!policy)return;
  return Object.freeze({policy:policy as ProfileRow['policy'],bands,rhythm,palette,seed});
 }});
}
