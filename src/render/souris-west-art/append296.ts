import {Box3,BufferAttribute,BufferGeometry,FloatType,StaticDrawUsage,Vector3,type TypedArray} from 'three';
import {PIN296 as PIN} from './clean-return-pins.ts';

const kinds={f32:Float32Array,u8:Uint8Array,i16:Int16Array,u16:Uint16Array};
type Key=keyof typeof PIN.lanes;
type View=Readonly<{attribute:BufferAttribute;array:TypedArray;version:number}>;
const keys=(Object.keys(PIN.lanes) as Key[]).sort();
const ordinary=keys.filter(k=>k!=='sr296Part');
const bytes=(x:ArrayBufferView):Uint8Array=>new Uint8Array(x.buffer,x.byteOffset,x.byteLength);
export const hex=(b:ArrayBuffer)=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export const digest=async (x:ArrayBufferView):Promise<string>=>hex(await crypto.subtle.digest('SHA-256',bytes(x).slice()));
const originalElements=(a:Uint16Array)=>{
 let count=0;
 for(let i=0;i<PIN.stockVertices;i++){
  if(i>=3525&&i<3531||i>=6957&&i<7005)continue;
  if(a[count++]!==i)return false;
 }
 return count===PIN.stockIndices&&a.length===count;
};
const pristine=(g:BufferGeometry)=>g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.groups.length&&
 g.getIndirect()===null&&!Object.keys(g.morphAttributes).length&&!g.morphTargetsRelative;
function checkBank(a:unknown,k:Key,rows:number):a is BufferAttribute{
 const t=PIN.lanes[k];
 return a instanceof BufferAttribute&&a.array.constructor===kinds[t.type]&&a.count===rows&&
  a.itemSize===t.width&&!a.normalized&&a.gpuType===FloatType&&a.usage===StaticDrawUsage&&!a.updateRanges.length;
}
function view(a:BufferAttribute):View{return {attribute:a,array:a.array,version:a.version};}
function current(a:unknown,v:View,k:Key,rows:number){
 return a===v.attribute&&checkBank(a,k,rows)&&a.array===v.array&&a.version===v.version;
}

export type Append296=Readonly<{old:BufferGeometry;art:BufferGeometry;current():boolean;dispose():void}>;
/** Only one cold authentication/append. Current checks pointer/layout/version,
 * not GL state or per-frame hashing. Independent native readback must prove
 * emitted bytes in both original Cover and the recess seats; raw JS writes without update are not API. */
export async function append296(old:BufferGeometry,tail:Readonly<Record<string,BufferAttribute>>,signal:AbortSignal):Promise<Append296|undefined>{
 if(signal.aborted||!pristine(old)||Object.keys(old.attributes).length!==ordinary.length-1||
    Object.keys(tail).length!==keys.length)return;
 const a=(g:BufferGeometry,k:Key)=>k==='E'?g.index:g.getAttribute(k);
 const historical=ordinary.map(k=>({k,attr:a(old,k)}));
 if(historical.some(({k,attr})=>!checkBank(attr,k,k==='E'?PIN.stockIndices:PIN.stockVertices))||
   keys.some(k=>!checkBank(tail[k],k,PIN.appendVertices)))return;
 const oldViews=historical.map(({k,attr})=>({k,v:view(attr as BufferAttribute)}));
 const box=old.boundingBox,sphere=old.boundingSphere;
 if(!sphere||!Number.isFinite(sphere.radius)||sphere.radius<=0||!sphere.center.toArray().every(Number.isFinite))return;
 const heldSphere=sphere.clone(),heldBox=box?.clone();
 const oldCurrent=()=>!signal.aborted&&pristine(old)&&Object.keys(old.attributes).length===ordinary.length-1&&
  old.boundingBox===box&&old.boundingSphere===sphere&&sphere.equals(heldSphere)&&(!box||!!heldBox&&box.equals(heldBox))&&
  oldViews.every(({k,v})=>current(a(old,k),v,k,k==='E'?PIN.stockIndices:PIN.stockVertices));
 if(!oldCurrent()||!originalElements(old.index!.array as Uint16Array))return;
 // Snapshot old plus tail before async hashing. Never transfer or mutate owner arrays.
 const snapshots=keys.map(k=>{
  const kind=kinds[PIN.lanes[k].type];
  const oldArray=k==='sr296Part'?new Float32Array(PIN.stockVertices*2):a(old,k)!.array.slice();
  const tailArray=tail[k].array.slice();
  const all=new kind(oldArray.length+tailArray.length);
  all.set(oldArray); all.set(tailArray,oldArray.length);
  return {k,oldArray,tailArray,all};
 });
 const same=(x:ArrayBufferView,y:ArrayBufferView)=>{
  const a0=bytes(x),b0=bytes(y);return a0.length===b0.length&&a0.every((v,i)=>v===b0[i]);
 };
 const digests=await Promise.all(snapshots.map(async ({k,oldArray,tailArray,all})=>{
  const lane=PIN.lanes[k];
  return all.byteLength===lane.byteCount&&(!lane.old||await digest(oldArray)===lane.old)&&
   await digest(tailArray)===lane.tail&&await digest(all)===lane.full;
 }));
 if(digests.some(n=>!n)||!oldCurrent()||snapshots.some(({k,oldArray,tailArray})=>
  k!=='sr296Part'&&!same(oldArray,a(old,k)!.array)||!same(tailArray,tail[k].array)))return;
 const e=snapshots.find(x=>x.k==='E')!.tailArray;
 if(!e.every((v,i)=>v===PIN.stockVertices+i))return;
 const oldPosition=new BufferAttribute(snapshots.find(x=>x.k==='position')!.oldArray,3);
 const artPosition=new BufferAttribute(snapshots.find(x=>x.k==='position')!.tailArray,3);
 const limit=heldBox??new Box3().setFromBufferAttribute(oldPosition),v=new Vector3();
 if(limit.isEmpty()||![...limit.min,...limit.max].every(Number.isFinite))return;
 for(let i=0;i<artPosition.count;i++){
  v.fromBufferAttribute(artPosition,i); if(!limit.containsPoint(v)||!heldSphere.containsPoint(v))return;
 }
 const art=new BufferGeometry(), artBox=heldBox?.clone()??null, artSphere=heldSphere.clone();
 for(const {k,all} of snapshots){
  const attr=new BufferAttribute(all,PIN.lanes[k].width,false);
  if(k==='E')art.setIndex(attr);else art.setAttribute(k,attr);
 }
 art.boundingSphere=artSphere;art.boundingBox=artBox;
 const entries=keys.map(k=>({k,v:view(a(art,k)! as BufferAttribute)}));
 let disposed=false;
 return {
  old,art,
  current:()=>!disposed&&oldCurrent()&&pristine(art)&&Object.keys(art.attributes).length===keys.length-1&&
    art.boundingBox===artBox&&art.boundingSphere===artSphere&&artSphere.equals(heldSphere)&&(!artBox||artBox.equals(heldBox!))&&
    entries.every(({k,v})=>current(a(art,k),v,k,k==='E'?PIN.finalIndices:PIN.finalVertices)),
  dispose(){if(!disposed){disposed=true;art.dispose();}},
 };
}
