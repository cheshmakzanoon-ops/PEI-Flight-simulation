import {BufferAttribute,BufferGeometry,FloatType,StaticDrawUsage} from 'three';
import {Q428} from './pins.ts';
const width={position:3,normal:3,uv:2,color:3,topFlag:1,facadeStyle:1} as const;
const fields=Object.keys(width)as (keyof typeof width)[];
const spans=Object.values(Q428.snapshots); // /428 and its explicitly protected old /268, /377, /633, /478, /466, /501 and peers.
const available=(g:BufferGeometry)=>g.index===null&&g.getIndirect()===null&&g.drawRange.start===0&&
 g.drawRange.count===Infinity&&!g.groups.length&&!g.morphTargetsRelative&&!Object.keys(g.morphAttributes).length&&
 Object.keys(g.attributes).length===fields.length;
const equal=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
export async function digest(a:Uint8Array<ArrayBuffer>){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
}
export function pinBanks(g:BufferGeometry,branch:'stock'|'prepared'){
 if(!(g instanceof BufferGeometry)||!available(g)||!g.boundingSphere)return;
 const N=branch==='prepared'?Q428.activeRows:Q428.stockRows;
 const signed=branch==='prepared'?Q428.activeBanks:Q428.stockBanks;
 const sphere=g.boundingSphere,sg=[...sphere.center.toArray(),sphere.radius];
 const bb=g.boundingBox,sb=bb?[...bb.min.toArray(),...bb.max.toArray()]:undefined;
 if(!sg.every(Number.isFinite)||sphere.radius<=0)return;
 const rows=fields.map(name=>{
  const attr=g.getAttribute(name);
  if(!(attr instanceof BufferAttribute)||attr.itemSize!==width[name]||attr.count!==N||
   attr.normalized||attr.gpuType!==FloatType||attr.usage!==StaticDrawUsage||attr.updateRanges.length||
   !(name==='facadeStyle'?attr.array instanceof Uint8Array:attr.array instanceof Float32Array)||
   attr.array.length!==N*attr.itemSize||!(attr.array.buffer instanceof ArrayBuffer))return;
  const {array,version}=attr,typed=new Uint8Array(array.buffer,array.byteOffset,array.byteLength),stride=attr.itemSize*array.BYTES_PER_ELEMENT;
  const sample=branch==='prepared'?spans.map(([lo,hi])=>[lo*stride,typed.slice(lo*stride,hi*stride)]as const):[];
  const stable=()=>g.getAttribute(name)===attr&&attr.array===array&&attr.version===version&&attr.itemSize===width[name]&&
   attr.count===N&&!attr.normalized&&attr.gpuType===FloatType&&attr.usage===StaticDrawUsage&&!attr.updateRanges.length&&
   sample.every(([start,raw])=>raw.every((q,i)=>Object.is(q,typed[start+i])));
  return {name,typed,sample,stable};
 });
 if(rows.some(x=>x===undefined))return;
 const layoutStill=()=>available(g)&&g.boundingSphere===sphere&&g.boundingBox===bb&&equal(sg,[...sphere.center.toArray(),sphere.radius])&&
  (!bb||!!sb&&equal(sb,[...bb.min.toArray(),...bb.max.toArray()]))&&rows.every(x=>x!.stable());
 let verified=false;
 return {
  geometry:g,culling:sg,
  async attest(){
   if(!layoutStill()||!globalThis.crypto?.subtle)return false;
   // One full set on original stock and one on the already-existing /268 reservation, never per-frame.
   // No new VBO, BufferGeometry, cloned original attribute or saved whole-array copy.
   const pass=await Promise.all(rows.map(async x=>await digest(x!.typed.slice())===signed[x!.name]));
   verified=pass.every(Boolean)&&layoutStill(); return verified;
  },
  valid:()=>verified&&layoutStill(),
 };
}
