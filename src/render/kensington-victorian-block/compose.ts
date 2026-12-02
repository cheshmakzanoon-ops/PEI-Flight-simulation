/** Private, marker-free exact #864 E1 + 20-cavity sibling source and banks.
 * This does not mount, change the source owner or paint anything. */
import {BufferAttribute,BufferGeometry} from 'three';
import {Q} from '../kensington-victorian-e1-study/stock-q-inputs.generated.ts';
import {BLOCK} from './recipe.generated.ts';
import {CAVITIES_GZIP} from './pack.generated.ts';
export type Pair=Readonly<{vertex:string;fragment:string}>;
export type StagePin=Readonly<{bytes:number;sha:string}>;
export const truth=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
const enc=new TextEncoder();
export const byteView=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
export async function hash(a:Uint8Array<ArrayBuffer>){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');}
export async function pinnedStages(p:Readonly<{vertex:StagePin;fragment:StagePin}>,s:Pair){
 return (await Promise.all(['vertex','fragment'].map(async name=>{
  const k=name as keyof Pair,v=enc.encode(s[k]);return v.length===p[k].bytes&&await hash(v)===p[k].sha;
 }))).every(Boolean);
}
function attach(s:string,anchor:string,d:string,before=false){
 if(s.split(anchor).length!==2)throw Error('source drift');
 return s.replace(anchor,()=>before?d+anchor:anchor+d);
}
export async function composeVictorianBlock(baseE1:Pair):Promise<Pair|undefined>{
 try{
  if(!await pinnedStages(BLOCK.snapshots.raw.incumbent,baseE1))return;
  const vertex=attach(attach(baseE1.vertex,BLOCK.h,BLOCK.vPart[0]!),BLOCK.a,BLOCK.vPart[1]!);
  const fragment=attach(attach(baseE1.fragment,BLOCK.h,BLOCK.fHeader),BLOCK.lighting,BLOCK.fBody,true);
  if(!await pinnedStages(BLOCK.snapshots.raw.beauty,{vertex,fragment}))return;
  return Object.freeze({vertex,fragment});
 }catch{return;}
}
export type Lane='position'|'normal'|'color'|'uv'|'topFlag'|'facadeStyle';
export const unindexed=(g:BufferGeometry)=>g.index===null&&g.getIndirect()===null&&!g.groups.length&&
 g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.morphTargetsRelative&&!Object.keys(g.morphAttributes).length;
const LE=(()=>{const v=new Uint16Array([0x0123]);return new Uint8Array(v.buffer)[0]===0x23;})();
type CapturedAttribute=Readonly<{g:BufferGeometry;k:string;index:boolean;a:BufferAttribute;array:BufferAttribute['array'];version:number;
 count:number;width:number;normalized:boolean;bytes:number}>;
export function snapped(g:BufferGeometry,k:string,index=false):CapturedAttribute|undefined{
 const a=index?g.getIndex():g.getAttribute(k);
 return a instanceof BufferAttribute?Object.freeze({g,k,index,a,array:a.array,version:a.version,count:a.count,width:a.itemSize,normalized:a.normalized,bytes:a.array.byteLength}):undefined;
}
export function retained(a:CapturedAttribute){
 return (a.index?a.g.index:a.g.getAttribute(a.k))===a.a&&a.a.array===a.array&&a.a.version===a.version&&
  a.a.count===a.count&&a.a.itemSize===a.width&&a.a.normalized===a.normalized&&a.a.array.byteLength===a.bytes;
}
export async function authenticate(a:CapturedAttribute,p:StagePin,permitted:()=>boolean){
 if(!truth(permitted)||!retained(a))return false;
 const b=Uint8Array.from(byteView(a.array));
 return b.byteLength===p.bytes&&await hash(b)===p.sha&&retained(a)&&truth(permitted)&&byteView(a.array).every((v,j)=>b[j]===v);
}
export async function decodeBlockTail(base64:string,permitted:()=>boolean){
 if(!LE||!truth(permitted)||typeof DecompressionStream==='undefined'||base64.length>6100)return;
 try{
  const b=Uint8Array.from(atob(base64),u=>u.charCodeAt(0));
  if(b.length!==BLOCK.packed||await hash(b)!==BLOCK.packedSHA||!truth(permitted))return;
  const bytes=new Uint8Array(BLOCK.opened),reader=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let used=0,ended=false;
  try{
   for(;;){
    const r=await reader.read();if(r.done){ended=true;break;}
    if(!truth(permitted)||used+r.value.length>bytes.length)return;
    bytes.set(r.value,used);used+=r.value.length;
   }
  }finally{
   if(!ended)try{await reader.cancel();}catch{}
   reader.releaseLock();
  }
  if(used!==bytes.length||await hash(bytes)!==BLOCK.openedSHA||!truth(permitted))return;
  const out=new Map<Lane,Float32Array<ArrayBuffer>|Uint8Array<ArrayBuffer>>();
  let at=0;
  for(const v of BLOCK.tail){
   const a=bytes.slice(at,at+v.bytes);at+=v.bytes;
   if(a.length!==v.bytes||await hash(a)!==v.sha256||!truth(permitted))return;
   const val=v.type==='u8'?a:new Float32Array(a.buffer);
   if(val.length!==v.width*(BLOCK.totalCount-BLOCK.oldCount))return;
   out.set(v.name as Lane,val);
  }
  if(at===bytes.length&&out.size===6&&truth(permitted))return out;
 }catch{return;}
}
export async function composeGeometry(g:BufferGeometry,permit:()=>boolean,tail=CAVITIES_GZIP){
 if(!LE||!truth(permit)||!unindexed(g)||Object.keys(g.attributes).length!==6)return;
 // Snapshot all live bank identities before any asynchronous call.
 const captured=BLOCK.tail.map(x=>snapped(g,x.name));
 if(captured.some(x=>!x))return;
 const stock=captured as CapturedAttribute[];
 const good=()=>truth(permit)&&unindexed(g)&&Object.keys(g.attributes).length===6&&stock.every(retained);
 if(!good())return;
 for(const a of stock){
  const v=Q.baseBank[a.k as Lane];
  if(a.width!==v.width||a.count!==v.count||a.normalized||
   !(v.type==='u8'?a.array instanceof Uint8Array:a.array instanceof Float32Array))return;
 }
 const s=stock.map(x=>Uint8Array.from(byteView(x.array)));
 const checks=await Promise.all(stock.map((x,i)=>hash(s[i]!).then(h=>h===Q.baseBank[x.k as Lane].sha)));
 if(!checks.every(Boolean)||!good())return;
 const append=await decodeBlockTail(tail,good);
 if(!append||!good()||!stock.every((x,i)=>byteView(x.array).every((v,j)=>v===s[i]![j])))return;
 const shape=new BufferGeometry();
 for(let i=0;i<stock.length;i++){
  const a=stock[i]!,w=append.get(a.k as Lane)!;
  const f=w instanceof Uint8Array?new Uint8Array(s[i]!.length+w.length):new Float32Array((s[i]!.length>>2)+w.length);
  const q=byteView(f);q.set(s[i]!);q.set(byteView(w),s[i]!.length);
  shape.setAttribute(a.k,new BufferAttribute(f,a.width));
 }
 shape.computeBoundingBox();shape.computeBoundingSphere();
 const bak=BLOCK.tail.map(x=>snapped(shape,x.name)!);
 const bounds=shape.boundingBox,sphere=shape.boundingSphere;
 const xyz=(v:Readonly<{x:number;y:number;z:number}>)=>[v.x,v.y,v.z];
 const outer=bounds&&sphere?[...xyz(bounds.min),...xyz(bounds.max),...xyz(sphere.center),sphere.radius]:[];
 const present=()=>good()&&unindexed(shape)&&Object.keys(shape.attributes).length===6&&bak.every(retained)&&
  shape.boundingBox===bounds&&shape.boundingSphere===sphere&&!!bounds&&!!sphere&&outer.length===10&&
  [...xyz(bounds.min),...xyz(bounds.max),...xyz(sphere.center),sphere.radius].every((x,i)=>x===outer[i]);
 if(!present()||shape.getAttribute('position').count!==BLOCK.totalCount){shape.dispose();return;}
 return {geometry:shape,present};
}
