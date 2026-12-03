import {decodeMatteGeorgetown} from './read-pack.ts';
export const assetName='world/buildings/gtown-matte-508-11449b97.pack';
const compressed=5181, expanded=38560;
const gzipHash='11449b970c7f25c98ce677ace6888c369512e13f3d015fd605be4681096b26d6';
const rawHash='43192c27edb8d3f091c14c7ce8031472212e722788949931540bcc3aab490c88';
const sha=async (b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
type Loader=typeof fetch;
const good=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
async function bounded(body:ReadableStream<Uint8Array>|null,size:number,signal:AbortSignal,live:()=>boolean){
 if(!body||!live())return;
 const reader=body.getReader(),out=new Uint8Array(size);
 const cancel=()=>void reader.cancel().catch(()=>{});
 signal.addEventListener('abort',cancel,{once:true});
 let used=0;
 try{
  while(live()){
   const {value,done}=await reader.read();if(!live())return;
   if(done)return used===size?out:undefined;
   if(!value||used+value.byteLength>size)return;
   out.set(value,used);used+=value.byteLength;
  }
 }finally{signal.removeEventListener('abort',cancel);cancel();reader.releaseLock();}
}
export async function fetchOptionalMatte(root:URL, page:URL, signal:AbortSignal,eligible:()=>boolean,fetcher:Loader=fetch){
 const live=()=>!signal.aborted&&good(eligible);
 if(!globalThis.crypto?.subtle||!live()||typeof DecompressionStream!=='function')return;
 const url=new URL(assetName,root);
 if(!/^https?:$/.test(url.protocol)||root.origin!==page.origin||url.origin!==page.origin||
    root.search||root.hash||url.search||url.hash||!root.pathname.endsWith('/')||!url.pathname.startsWith(root.pathname))return;
 try{
  const res=await fetcher(url,{signal,method:'GET',credentials:'same-origin',redirect:'error'});
  // Fetch removes HTTP transport compression before exposing the body.
  // Browsers still see Content-Encoding and Content-Length describing the
  // transferred envelope (GitHub Pages may gzip the already-packed file).
  // Check the identity size when it applies, then always pin the exact
  // 5,181 decoded packed bytes before opening our own gzip member.
  const coding=res.headers.get('content-encoding')?.trim().toLowerCase()??'identity';
  const validTransport=coding==='identity'?res.headers.get('content-length')===String(compressed):
   coding==='gzip'||coding==='br'||coding==='deflate'||coding==='zstd';
  if(!live()||res.status!==200||res.url!==url.href||res.redirected||!validTransport){
   void res.body?.cancel().catch(()=>{});return;
  }
  const wire=await bounded(res.body,compressed,signal,live);
  if(!wire||!live()||await sha(wire)!==gzipHash||!live())return;
  const raw=await bounded(new Blob([wire]).stream().pipeThrough(new DecompressionStream('gzip')),expanded,signal,live);
  if(!raw||!live())return;
  const result=await decodeMatteGeorgetown(raw,rawHash,signal);
  return live()?result:undefined;
 }catch{return;}
}
