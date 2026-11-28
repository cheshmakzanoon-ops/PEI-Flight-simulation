/** Verified detached scene delta. This module does not load or install any asset itself. */
const cells=new Set([90*112+77,91*112+77,90*112+78,91*112+78,
 89*112+79,90*112+79,91*112+79,89*112+80,90*112+80,91*112+80,
 89*112+81,90*112+81,89*112+82,90*112+82,89*112+83,90*112+83]);
const N=12769,K=2683,A=16194,S=75264,B=64604,W=37509;
export const dryDeltaPins=Object.freeze({
 stockP:'b0113e1548bdd5248538754b71e1888ae673d99d5f15a5e90697b063d85e902b',
 stockE:'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa',
 wire:'f5ed7b9667e2c7b2700c575f15a05ee9562070b15dded03eb21217e9de985dbf',
 raw:'f22562ca837216251abc779056be3d9489f60e46fa2126faf6787c6eef846333',
 fullP:'6cbbfe9dd12311a2fe1edbc33482e688172df68371208815504a3dc71cbafe2c',
 fullE:'7b0f306651019308650ebca6c25eaf3c4f02251e672739fb8a81c837ec246757'
});
const sha=async(v:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),p=>p.toString(16).padStart(2,'0')).join('');
const bytes=(q:Float32Array<ArrayBuffer>|Uint16Array<ArrayBuffer>)=>new Uint8Array(q.buffer,q.byteOffset,q.byteLength);
async function exactGzip(z:Uint8Array<ArrayBuffer>){
 const r=new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const payload=new Uint8Array(B);
 let cursor=0;
 try{
  while(true){
   const {value,done}=await r.read();if(done)break;
   if(!value||cursor+value.length>B){await r.cancel();return;}
   payload.set(value,cursor);cursor+=value.length;
  }
  if(cursor===B)return payload;
 }finally{r.releaseLock();}
}
export async function reconstructWoodDryDelta(
 transmitted:Uint8Array<ArrayBuffer>,stockPosition:Float32Array<ArrayBuffer>,stockElements:Uint16Array<ArrayBuffer>,
 sourceStill:()=>boolean,
){
 try{
  if(!sourceStill()||stockPosition.length!==3*N||stockElements.length!==S||
     (transmitted.length!==W&&transmitted.length!==B))return;
  // No views on mutable caller buffers cross async hashes; version guard binds actual material position separately.
  const wire=transmitted.slice(),oldP=stockPosition.slice(),oldE=stockElements.slice();
  const [wp,we,h]=await Promise.all([sha(bytes(oldP)),sha(bytes(oldE)),sha(wire)]);
  if(!sourceStill()||wp!==dryDeltaPins.stockP||we!==dryDeltaPins.stockE)return;
  const src=wire.length===B&&h===dryDeltaPins.raw?wire:h===dryDeltaPins.wire?await exactGzip(wire):undefined;
  if(!src||await sha(src)!==dryDeltaPins.raw||!sourceStill())return;
  const dv=new DataView(src.buffer,src.byteOffset,src.byteLength);
  if(dv.getUint32(0)!==0x57445031||dv.getUint16(4)!==1||dv.getUint16(6)!==16||
     dv.getUint32(8)!==N||dv.getUint32(12)!==K||dv.getUint32(16)!==A)return;
  const p=new Float32Array((N+K)*3),e=new Uint16Array(S-6*cells.size+A);
  p.set(oldP);
  for(let i=0;i<K*3;i++){
   const y=dv.getFloat32(20+i*4,true);
   if(!Number.isFinite(y))return;
   p[3*N+i]=y;
  }
  let cur=0;
  for(let i=0;i<112*112;i++)if(!cells.has(i)){
   e.set(oldE.subarray(6*i,6*i+6),cur);cur+=6;
  }
  const end=20+K*3*4;
  if(cur!==S-6*cells.size||end+2*A!==src.length)return;
  for(let i=0;i<A;i++){
   const idx=dv.getUint16(end+i*2,true);if(idx>=N+K)return;
   e[cur+i]=idx;
  }
  const [hp,he]=await Promise.all([sha(bytes(p)),sha(bytes(e))]);
  if(hp!==dryDeltaPins.fullP||he!==dryDeltaPins.fullE||!sourceStill())return;
  return {position:p,elements:e};
 }catch{return;}
}
