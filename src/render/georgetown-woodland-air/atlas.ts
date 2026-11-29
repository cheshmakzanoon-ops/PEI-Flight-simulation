import type {Texture} from 'three';
import {FOREST_SOURCE} from './material.ts';
const sha=(data:ArrayBuffer)=>crypto.subtle.digest('SHA-256',data).then(a=>Array.from(new Uint8Array(a),q=>q.toString(16).padStart(2,'0')).join(''));
export const textHash=(s:string)=>sha(new TextEncoder().encode(s).buffer);
export function loadedForestImage(t:Texture):HTMLImageElement|undefined{
 const i=t.image;if(!(i instanceof HTMLImageElement)||!i.complete||i.naturalWidth!==1024||i.naturalHeight!==512)return;
 try{const u=new URL(i.currentSrc,location.href);return u.origin===location.origin&&u.href===new URL(import.meta.env.BASE_URL+'art/canopy.webp',location.href).href?i:undefined;}catch{return;}
}
const ATLAS_BYTES=142788;
/** Bound actual transfer retained in JS even when the origin omitted Content-Length. */
export async function readForestBytes(body:ReadableStream<Uint8Array>|null,signal:AbortSignal){
 if(!body||signal.aborted)return;const reader=body.getReader(),bytes=new Uint8Array(ATLAS_BYTES);let off=0,finished=false;
 try{while(!signal.aborted){const part=await reader.read();if(part.done){finished=true;return off===bytes.length?bytes.buffer:undefined;}
   if(!part.value||part.value.length>bytes.length-off)return;bytes.set(part.value,off);off+=part.value.length;}}
 finally{if(!finished)try{await reader.cancel();}catch{/* aborted network */}reader.releaseLock();}
}
/** One Dispatch-only pin of the same-origin response and browser-decoded original image.
 * The browser's canvas readback may premultiply transparent colours. It attests the two
 * same-browser RGBA views match, not a direct read of the driver's internal texture. */
export async function confirmForestAtlas(t:Texture,signal:AbortSignal,alive:()=>boolean){
 const i=loadedForestImage(t);if(!i||signal.aborted||!alive())return false;
 const r=await fetch(i.currentSrc,{signal,credentials:'same-origin',redirect:'error',cache:'force-cache'});
 if(!r.ok||r.redirected||r.url!==i.currentSrc||(r.headers.has('content-length')&&r.headers.get('content-length')!=='142788'))return false;
 const bytes=await readForestBytes(r.body,signal);if(!bytes||await sha(bytes)!==FOREST_SOURCE.atlas||!alive()||signal.aborted)return false;
 const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'})),verified=new Image();verified.src=url;
 try{
  await verified.decode();if(verified.naturalWidth!==1024||verified.naturalHeight!==512||signal.aborted||!alive()||loadedForestImage(t)!==i)return false;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  try{
   const ctx=canvas.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});if(!ctx)return false;
   const h=async(im:HTMLImageElement)=>{ctx.clearRect(0,0,1024,512);ctx.drawImage(im,0,0);return sha(ctx.getImageData(0,0,1024,512).data.buffer as ArrayBuffer);};
   const [a,b]=await Promise.all([h(i),h(verified)]);return a===b&&!signal.aborted&&alive()&&loadedForestImage(t)===i;
  }finally{canvas.width=canvas.height=1;}
 }finally{URL.revokeObjectURL(url);}
}
