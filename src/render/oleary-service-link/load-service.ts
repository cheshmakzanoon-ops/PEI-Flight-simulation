import {decodeServiceOfferPack} from './service-pack.ts';
const SIZE=5472;
type Packet=NonNullable<Awaited<ReturnType<typeof decodeServiceOfferPack>>>;

export async function readServicePack(signal:AbortSignal,url:URL,ownerOrigin:string,request:typeof fetch=fetch):Promise<Packet|undefined>{
 if(signal.aborted||url.origin!==ownerOrigin||!(url.protocol==='http:'||url.protocol==='https:')||
    url.username||url.password||url.search||url.hash)return;
 let body:ReadableStream<Uint8Array>|null=null;
 try{
  const response=await request(url,{signal,redirect:'error',credentials:'same-origin'});
  body=response.body;
  if(!body||signal.aborted||response.status!==200||response.redirected||response.url!==url.href||
     response.headers.has('content-range')||response.headers.has('content-encoding')||
     response.headers.get('content-length')!==String(SIZE)||
     response.headers.get('content-type')!=='application/octet-stream')return;
  const reader=body.getReader(),data=new Uint8Array(SIZE);
  let count=0,done=false;
  try{
   while(!signal.aborted){
    const next=await reader.read();
    if(next.done){done=true;break;}
    if(next.value.length===0||count+next.value.length>SIZE)return;
    data.set(next.value,count);count+=next.value.length;
   }
  }finally{
   if(!done)void reader.cancel().catch(()=>{});
   reader.releaseLock();body=null;
  }
  if(!done||signal.aborted||count!==SIZE)return;
  const decoded=await decodeServiceOfferPack(data.buffer);
  if(!signal.aborted)return decoded;
 }catch{}
 finally{if(body)void body.cancel().catch(()=>{});}
}
export const loadOlearyServicePack=(signal:AbortSignal)=>
 readServicePack(signal,new URL('./service-candidate.bin?no-inline',import.meta.url),location.origin);
