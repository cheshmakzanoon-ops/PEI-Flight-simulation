/** Bounded two-bank candidate reader and exact original received row verifier. */
import {BufferGeometry,BufferAttribute,Mesh,ShaderMaterial,type Texture} from 'three';
import {BROAD as PACK} from './broad-wire.ts';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';
import {fittedOriginal,type Report} from './fitted-source.ts';
import {facadeFinish} from './broad-finish.ts';
import {SOURCE_264} from './signed-stock-facade.ts';
const hash=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const bounded=async(input:ReadableStream<Uint8Array>,max:number)=>{
 const rd=input.getReader(),a=new Uint8Array(max);
 let at=0;
 try{for(;;){
  const x=await rd.read();if(x.done)break;
  if(at+x.value.length>max){await rd.cancel();return;}
  a.set(x.value,at);at+=x.value.length;
 }}catch{return;}finally{rd.releaseLock();}
 return a.subarray(0,at);
};
export async function authenticOldChunk(wire:ArrayBuffer){
 if(wire.byteLength!==20163||!globalThis.crypto?.subtle||typeof DecompressionStream==='undefined'||
    await hash(new Uint8Array(wire))!==SOURCE_264.chunk)return false;
 try{
  const raw=await bounded(new Blob([wire]).stream().pipeThrough(new DecompressionStream('gzip')),1_000_000);
  if(!raw)return false;
  const rows=JSON.parse(dec.decode(raw)).features;
  return Array.isArray(rows)&&rows.length===399&&await hash(enc.encode(JSON.stringify(rows[SOURCE_264.ordinal])))===SOURCE_264.sourceRow;
 }catch{return false;}
}
/** Decode only the closed 2,616 authored corners. Source roof stays in the original actor. */
export async function decodeBroad(wire:Uint8Array<ArrayBuffer>){
 if(wire.length!==PACK.packedBytes||!globalThis.crypto?.subtle||typeof DecompressionStream==='undefined'||
    await hash(wire)!==PACK.packed)return;
 const raw=await bounded(new Blob([wire]).stream().pipeThrough(new DecompressionStream('gzip')),PACK.bytes);
 if(!raw||raw.length!==PACK.bytes||await hash(raw)!==PACK.raw||dec.decode(raw.subarray(0,8))!=='PEIQ264B')return;
 const v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);if(v.getUint32(8,true)!==PACK.positions||v.getUint32(12,true)!==PACK.attrs.length)return;
 const out=new BufferGeometry();
 for(const x of PACK.attrs){
  const b=raw.slice(x.offset,x.offset+x.bytes);if(await hash(b)!==x.sha){out.dispose();return;}
  const a=x.type==='Uint8Array'?b:new Float32Array(b.buffer);
  if(a.length!==PACK.positions*x.size||!a.every(Number.isFinite)){out.dispose();return;}
  out.setAttribute(x.key,new BufferAttribute(a,x.size));
 }
 out.computeBoundingBox();out.computeBoundingSphere();
 return out;
}
// Keep each signed original fit proof private to its optional authored mesh.
const originalFitProof=new WeakMap<Mesh,()=>boolean>();
export const modeled264FitStill=(mesh:Mesh)=>originalFitProof.get(mesh)?.()===true;
export async function prepareModeled264(readOld:ArrayBuffer,signal:AbortSignal,old:BufferGeometry,stock:ShaderMaterial,environment:Texture|null,report:Report){
 if(signal.aborted)return;
 const original=await authenticOldChunk(readOld);report({kind:'exact-original-received-region-row',ok:original});
 if(!original||signal.aborted)return;
 const pair=await fittedOriginal(old,stock,environment,report);
 if(!pair?.current()||signal.aborted)return;
 const url=new URL('./modeled-264.wpack',import.meta.url),sameOrigin=url.origin===location.origin;
 report({kind:'same-origin-authored-pack',ok:sameOrigin,facts:{path:url.pathname}});
 if(!sameOrigin)return;
 const res=await fetch(url,{signal,redirect:'error'});
 if(!res.ok||res.url!==url.href||res.headers.has('Content-Encoding')||!res.body)return;
 const bytes=await bounded(res.body,PACK.packedBytes);
 if(!bytes||signal.aborted)return;
 const g=await decodeBroad(bytes);
 if(!g||signal.aborted){g?.dispose();return;}
 try{
  if(!pair.current()){g.dispose();return;}
  const patch=facadeFinish({v:stock.vertexShader,f:stock.fragmentShader},'edited'),m=forkLiveShaderUniforms(stock);
  if(!pair.current()||pair.texture.source.version!==pair.sourceVersion){g.dispose();m.dispose();return;}
  // Keep the actual original fit bank on the retained old owner. The signed
  // authored planes use their own fresh construction rather than printed stock windows.
  g.setAttribute('townWallFit',new BufferAttribute(new Int16Array(PACK.positions*3),3,false));
  m.vertexShader=patch.v;m.fragmentShader=patch.f;
  // Stock World shader clock, texture pointers and common uniforms remain live.
  m.uniforms=stock.uniforms;
  m.name='Exact inboard broad-bay modeled Summerside wall faces';
  m.customProgramCacheKey=()=>stock.customProgramCacheKey()+'|modeled-s264-broad-bay-v2';
  m.needsUpdate=true;
  const mesh=new Mesh(g,m);
  originalFitProof.set(mesh,pair.current);
  return mesh;
 }catch(e){g.dispose();throw e;}
}
