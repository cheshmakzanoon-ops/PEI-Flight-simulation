/** Detached exact V5 geometry reader. Does not attach, mount or draw. */
import {BufferAttribute,BufferGeometry,StaticDrawUsage,Vector3} from 'three';
import {V5} from './pins.ts';
const sizes={position:3,normal:3,color:3,uv:2,topFlag:1,facadeStyle:1,homeFinish:4}as const;
const keys=Object.keys(sizes)as (keyof typeof sizes)[];
const sha=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
const aBytes=(a:BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength).slice();
const equal=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
export async function prepareReliefGeometry(original:BufferGeometry,asset:Uint8Array<ArrayBuffer>,ownerCurrent:()=>boolean){
 if(!globalThis.crypto?.subtle||!ownerCurrent()||asset.length!==V5.packedBytes||original.groups.length||
    Object.keys(original.attributes).length!==7||original.drawRange.start!==0||original.drawRange.count!==Infinity||!original.boundingSphere||!original.boundingBox)return;
 const oldE=original.index;
 if(!oldE||!(oldE.array instanceof Uint16Array)||oldE.count!==V5.oldDraw||oldE.itemSize!==1||oldE.normalized||oldE.usage!==StaticDrawUsage)return;
 const rows=keys.map(k=>{
  const a=original.getAttribute(k);
  if(!(a instanceof BufferAttribute)||a.count!==V5.original||a.itemSize!==sizes[k]||a.normalized||a.usage!==StaticDrawUsage||
     !(k==='facadeStyle'?a.array instanceof Uint8Array:a.array instanceof Float32Array))return;
  return [k,a,a.array,a.version,aBytes(a)]as const;
 });
 if(rows.some(r=>!r))return;
 const banks=rows as NonNullable<(typeof rows)[number]>[];
 const e=oldE.array,ev=oldE.version,E=aBytes(oldE),sphere=original.boundingSphere,box=original.boundingBox;
 const current=()=>ownerCurrent()&&original.boundingBox===box&&original.boundingSphere===sphere&&original.index===oldE&&oldE.array===e&&oldE.version===ev&&
   banks.every(([k,a,ref,gen])=>original.getAttribute(k)===a&&a.array===ref&&a.version===gen);
 const exact=()=>current()&&equal(E,aBytes(oldE))&&banks.every(([,a,,,v])=>equal(v,aBytes(a)));
 const packed=asset.slice();
 if(await sha(packed)!==V5.packedSHA||!current())return;
 let payload:Uint8Array<ArrayBuffer>;
 try{payload=new Uint8Array(await new Response(new Response(packed).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
 catch{return;}
 if(payload.length!==V5.rawBytes||await sha(payload)!==V5.rawSHA||!current())return;
 if(await sha(E)!==V5.parts.index.old||!(await Promise.all(banks.map(async ([k,,,,b])=>await sha(b)===V5.parts[k].old))).every(Boolean)||!exact())return;
 const part=(k:keyof typeof V5.parts)=>{const a=V5.parts[k];return payload.slice(a.begin,a.begin+a.bytes);};
 const values:Object=Object.fromEntries(await Promise.all(keys.map(async k=>{
  const b=part(k);
  if(await sha(b)!==V5.parts[k].append)return [k,undefined];
  return [k,b];
 })));
 const art=values as Record<keyof typeof sizes,Uint8Array<ArrayBuffer>|undefined>;
 if(keys.some(k=>!art[k])||!current())return;
 const eb=part('index');
 const tail=new Uint16Array(eb.buffer);
 if(await sha(eb)!==V5.parts.index.append||tail.length!==V5.appended||
  !tail.every((n,i)=>n===V5.original+i)||!exact())return;
 const last=new Uint16Array(V5.draw);
 last.set(e);last.set(tail,e.length);
 const u=new Uint8Array(last.buffer);
 if(await sha(u)!==V5.parts.index.whole||!exact())return;
 const g=new BufferGeometry();
 for(const [k,,,,b] of banks){
  const a=art[k]!;
  const out=new Uint8Array(b.length+a.length);out.set(b);out.set(a,b.length);
  if(await sha(out)!==V5.parts[k].whole||!current()){g.dispose();return;}
  g.setAttribute(k,new BufferAttribute(k==='facadeStyle'?out:new Float32Array(out.buffer),sizes[k]));
 }
 const newP=g.getAttribute('position'),v=new Vector3();
 for(let i=V5.original;i<V5.new;i++){
  v.fromBufferAttribute(newP,i);
  // Model is inboard; the independent V5 source validates closed per-wall
  // boundaries. Changing culling bounds would violate fallback scope.
  if(![v.x,v.y,v.z].every(Number.isFinite)||!box.containsPoint(v)||!sphere.containsPoint(v)){g.dispose();return;}
 }
 g.setIndex(new BufferAttribute(last,1));
 g.boundingBox=box.clone();g.boundingSphere=sphere.clone();
 if(!exact()){g.dispose();return;}
 let live=true;
 return {original,candidate:g,current:()=>live&&current(),exact:()=>live&&exact(),
    dispose(){if(live){live=false;g.dispose();}}};
}
