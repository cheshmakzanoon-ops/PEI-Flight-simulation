import {PINS} from './pins.ts';
import {readFieldWire} from './wire.ts';
const ZIP='eb19bd79ace4d910eeafb9fc7edd260674768628fc104485e43b5ca9351c0092';
async function bounded(src:ReadableStream<Uint8Array>,limit:number){
 const r=src.getReader(),out=new Uint8Array(limit);let n=0;
 try{for(;;){const q=await r.read();if(q.done)break;if(!q.value||n+q.value.length>limit){await r.cancel();return;}out.set(q.value,n);n+=q.value.length;}}finally{r.releaseLock();}
 return n===limit?out:undefined;
}
/** Data is already distributed by the detached shoulder study; bundling uses this same file, not a second independent source. */
export async function loadKingsFieldPacket(signal:AbortSignal,url=new URL('../../../tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz',import.meta.url).href,request=fetch){
 if(signal.aborted||!globalThis.crypto?.subtle||typeof DecompressionStream!=='function')return;
 const r=await request(url,{signal,credentials:'same-origin',redirect:'error'});if(r.status!==200||!r.body)return;
 const z=await bounded(r.body,PINS.zip);if(!z||signal.aborted)return;
 const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',z)),v=>v.toString(16).padStart(2,'0')).join('');if(h!==ZIP||signal.aborted)return;
 const raw=await bounded(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip')),PINS.length);
 if(!raw||signal.aborted)return;return readFieldWire(raw.buffer);
}
