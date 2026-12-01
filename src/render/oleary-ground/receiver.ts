/** Exact ground receiver already emitted by the normal route. */
import {BufferAttribute,type BufferGeometry,type Mesh} from 'three';
import {PAIR_FIELD} from './admission.ts';
const matrix=[1,0,0,0, 0,1,0,0, 0,0,1,0, -76162.8828125,0,-22737.494140625,1] as const;
const oldP='f5ea08d6d7b23b5cc4dbe21c7669329e2644cf571e30cdc8fc2d67e19354bd38';
const oldUV='e24da0e452e1f02e6d95f9896d81e8b35e47852bb04c832976d7bed925a9ce4b';
const oldE='33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa';
const sha=async(b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const raw=(a:BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength).slice();
async function exactBody(stream:ReadableStream<Uint8Array>,count:number,signal:AbortSignal){
 const reader=stream.getReader(),buf=new Uint8Array(count);
 let i=0;
 try{
  for(;;){
   const row=await reader.read();if(row.done)break;
   if(signal.aborted||i+row.value.length>count){await reader.cancel();return;}
   buf.set(row.value,i);i+=row.value.length;
  }
 }finally{reader.releaseLock();}
 if(i===count&&!signal.aborted)return buf;
}
export async function readOlearyShadowField(signal:AbortSignal){
 const uri=new URL('./daylight-shadow.r8.gz?no-inline',import.meta.url);
 if(uri.origin!==location.origin||signal.aborted||!crypto?.subtle||typeof DecompressionStream==='undefined')return;
 const r=await fetch(uri,{signal,redirect:'error',credentials:'same-origin'});
 const transfer=1338;
 if(r.status!==200||r.url!==uri.href||r.headers.get('content-length')!==String(transfer)||
    r.headers.has('content-range')||r.headers.has('content-encoding')||!r.body){void r.body?.cancel().catch(()=>{});return;}
 const body=await exactBody(r.body,transfer,signal);
 if(!body||await sha(body)!=='f4eb0aba9f19264f903940d226854254f68e7523cffdda838b1f4a795802b5ea'||signal.aborted)return;
 const raw=await exactBody(new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip')),
  PAIR_FIELD.width*PAIR_FIELD.height,signal);
 if(raw&&!signal.aborted&&await sha(raw)===PAIR_FIELD.rawSHA)return raw;
}
export async function exactLiveN112(mesh:Mesh<BufferGeometry>,eligible:()=>boolean){
 const {geometry:g}=mesh,p=g.getAttribute('position'),uv=g.getAttribute('uv'),e=g.index;
 if(!eligible()||!(p instanceof BufferAttribute&&p.array instanceof Float32Array&&p.itemSize===3&&p.count===12769)||
  !(uv instanceof BufferAttribute&&uv.array instanceof Float32Array&&uv.itemSize===2&&uv.count===12769)||
  !(e instanceof BufferAttribute&&e.array instanceof Uint16Array&&e.itemSize===1&&e.count===75264))return;
 const original=[p,uv,e].map(a=>({attr:a,bank:a.array,version:a.version}));
 const current=()=>eligible()&&mesh.geometry===g&&g.getAttribute('position')===p&&g.getAttribute('uv')===uv&&g.index===e&&
  original.every(({attr,bank,version})=>attr.array===bank&&attr.version===version)&&
  matrix.every((v,i)=>Object.is(Math.fround(mesh.matrixWorld.elements[i]),v));
 if(!current())return;
 const found=await Promise.all([sha(raw(p)),sha(raw(e)),sha(raw(uv))]);
 if(current()&&found[0]===oldP&&found[1]===oldE&&found[2]===oldUV)return current;
}
