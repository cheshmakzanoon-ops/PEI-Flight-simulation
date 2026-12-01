import {BufferAttribute,BufferGeometry,FloatType,StaticDrawUsage,Vector3} from 'three';
import {V5} from '../souris-harbour-relief/pins.ts';
import type {RoadsideShape} from './shape-authority.ts';
import {roadsideSuffix as pin} from './roadside-suffix-pins.ts';
import {appendRoadsideBanks,type Bank,type RoadsideSuffix} from './roadside-suffix.ts';
const layout={position:3,normal:3,color:3,uv:2,topFlag:1,facadeStyle:1,homeFinish:4,index:1} as const;
const keys=Object.keys(layout) as Bank[];
const staged=new WeakSet<RoadsideShape>();
export const ownRoadsideShape=(q:RoadsideShape)=>staged.has(q);
const oldRows=pin.rows-pin.newTailRows;
const oldDraw=23667,fullDraw=24411,roofDraw=22065;
const digest=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),
 n=>n.toString(16).padStart(2,'0')).join('');
const equal=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((n,i)=>n===b[i]);
const allowed=(fn:()=>boolean)=>{try{return fn()===true;}catch{return false;}};
const normal=(g:BufferGeometry,range=Infinity)=>g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===range&&
 !g.getIndirect()&&!g.morphTargetsRelative&&Object.keys(g.morphAttributes).length===0&&Object.keys(g.attributes).length===7;
const attr=(g:BufferGeometry,key:Bank)=>key==='index'?g.index:g.getAttribute(key);
function stamp(g:BufferGeometry,rows:number,indices:number){
 const box=g.boundingBox,sphere=g.boundingSphere,r=g.drawRange,groups=g.groups;
 if(!box||!sphere||!normal(g))return;
 const bbox=box.clone(),bs=sphere.clone();
 const entries=keys.map(key=>{
  const a=attr(g,key);
  const count=key==='index'?indices:rows,n=layout[key];
  const typed=key==='index'?Uint16Array:key==='facadeStyle'?Uint8Array:Float32Array;
  if(!(a instanceof BufferAttribute)||!(a.array instanceof typed)||!(a.array.buffer instanceof ArrayBuffer)||a.count!==count||
     a.itemSize!==n||a.normalized||a.gpuType!==FloatType||a.usage!==StaticDrawUsage)return;
  const view=a.array,buffer=a.array.buffer,version=a.version,len=view.byteLength;
  return [key,new Uint8Array(buffer,view.byteOffset,len),()=>attr(g,key)===a&&
   a.array===view&&a.array.buffer===buffer&&a.array.byteLength===len&&a.version===version&&
   a.count===count&&a.itemSize===n&&!a.normalized&&a.gpuType===FloatType&&a.usage===StaticDrawUsage]as const;
 });
 if(entries.some(x=>!x))return;
 const atoms=entries as NonNullable<(typeof entries)[number]>[];
 return {box,sphere,banks:Object.fromEntries(atoms.map(([k,v])=>[k,v])) as Record<Bank,Uint8Array<ArrayBuffer>>,
  current:(range=Infinity)=>normal(g,range)&&g.drawRange===r&&g.groups===groups&&g.boundingBox===box&&
    g.boundingSphere===sphere&&box.equals(bbox)&&sphere.equals(bs)&&atoms.every(d=>d[2]())};
}
/** Prepare a bounded superseding allocation off-scene. The normal V5 sorted
 * program may use its hash-identical 23,667-index prefix if this option fails. */
export async function buildRoadsideGeometry(source:BufferGeometry,foundation:BufferGeometry,packet:RoadsideSuffix,owner:()=>boolean,signal:AbortSignal){
 const v=stamp(source,oldRows,oldDraw),f=stamp(foundation,V5.original,roofDraw);
 const rolling=()=>!signal.aborted&&allowed(owner)&&v?.current()===true&&f?.current()===true;
 if(!v||!f||!rolling()||!v.box.equals(f.box)||!v.sphere.equals(f.sphere)||V5.oldDraw!==roofDraw||
    pin.parts.index.prefixBytes!==oldDraw*2||pin.parts.index.candidateBytes!==fullDraw*2)return;
 const banks=await appendRoadsideBanks(packet,v.banks,rolling,signal);
 if(!banks||!rolling())return;
 // Independently certify the preceding roof range in every bank and its
 // exact unmounted original foundation. This is cold work, never a RAF.
 for(const k of keys){
  const old=f.banks[k],exact=banks[k].subarray(0,old.length);
  if(await digest(exact)!==V5.parts[k].old||!rolling()||!equal(exact,old))return;
 }
 if(!banks||!rolling())return;
 const g=new BufferGeometry();let keep=false;
 try{
  for(const key of keys){
   const u=banks[key],a=new BufferAttribute(key==='index'?new Uint16Array(u.buffer):key==='facadeStyle'?u:new Float32Array(u.buffer),layout[key]);
   if(key==='index')g.setIndex(a);else g.setAttribute(key,a);
  }
  const pos=g.getAttribute('position'),p=new Vector3();
  for(let i=oldRows;i<pin.rows;i++){
   p.fromBufferAttribute(pos,i);
   if(!Number.isFinite(p.lengthSq())||!v.box.containsPoint(p)||!v.sphere.containsPoint(p))return;
  }
  g.boundingBox=v.box.clone();g.boundingSphere=v.sphere.clone();
  const selected=stamp(g,pin.rows,fullDraw);
  if(!selected||!rolling())return;
  let alive=true;keep=true;
  // Transport cancellation is separate from ownership of a completed lease;
  // each actual draw still rechecks the signed owner and immutable slot.
  const valid=(count=Infinity)=>alive&&allowed(owner)&&v.current()&&f.current()&&selected.current(count);
  const proof:RoadsideShape=Object.freeze({geometry:g,above:source,foundation,oldDraw,fullDraw,roofDraw,current:()=>valid(),
   supportedRange:(count:number)=>[Infinity,oldDraw,roofDraw].includes(count)&&valid(count),
   dispose(){if(alive){alive=false;g.dispose();}}});
  staged.add(proof);return proof;
 }finally{if(!keep)g.dispose();}
}
