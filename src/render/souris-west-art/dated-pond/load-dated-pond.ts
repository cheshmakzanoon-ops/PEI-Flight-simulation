const BYTE_COUNT=108090;
const assetUrl=new URL('./dated-pond-shape.json',import.meta.url);
/** Best-effort, bounded same-origin read. Raw ownership authentication is performed by the composer. */
export async function loadDatedPond(signal:AbortSignal):Promise<Uint8Array|undefined>{
 if(signal.aborted||assetUrl.origin!==globalThis.location?.origin)return;
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),1500);
 const abort=()=>stop.abort();
 signal.addEventListener('abort',abort,{once:true});
 try{
  if(signal.aborted)return;
  const response=await fetch(assetUrl,{signal:stop.signal,redirect:'error',credentials:'same-origin'});
  if(!response.ok||response.status!==200||response.url!==assetUrl.href||!response.body)return;
  const headers=response.headers,compressed=headers.get('content-encoding'),size=headers.get('content-length');
  if(size!==null&&!compressed&&size!==String(BYTE_COUNT))return;
  const reader=response.body.getReader(),out=new Uint8Array(BYTE_COUNT);
  let count=0;
  try{
   for(;;){
    const part=await reader.read();
    if(part.done)break;
    if(!part.value.byteLength||part.value.byteLength>out.length-count)return;
    out.set(part.value,count);count+=part.value.byteLength;
   }
  }finally{if(count!==out.length)void reader.cancel().catch(()=>{});reader.releaseLock();}
  return count===out.length&&!signal.aborted&&!stop.signal.aborted?out:undefined;
 }catch{return;}
 finally{clearTimeout(timer);signal.removeEventListener('abort',abort);stop.abort();}
}
