import {Box3,Vector3,BufferGeometry,BufferAttribute,StaticDrawUsage,type TypedArray} from 'three';
const kinds={Float32Array,Int16Array,Uint8Array,Uint32Array};
type Bank=Readonly<{type:Exclude<keyof typeof kinds,'Uint32Array'>;size:number;sha:string}>;
type Pin=Readonly<{stockRows:number;appendRows:number;indexCount:number;unsignedIndexSha:string;
 old:Readonly<Record<string,Bank>>;tail:Readonly<Record<string,Bank>>;blockedOldRows:readonly (readonly [number,number])[];lookSha?:string}>;
const bytes=(x:ArrayBufferView)=>new Uint8Array(x.buffer,x.byteOffset,x.byteLength);
const sha=async(x:ArrayBufferView)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(x).slice())),v=>v.toString(16).padStart(2,'0')).join('');
const pristine=(g:BufferGeometry)=>g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.groups.length&&g.getIndirect()===null&&
 !Object.keys(g.morphAttributes).length&&!g.morphTargetsRelative;

/** Extension of one already indexed building draw. Never put previously
 * excluded Crockett vertices back on the live index or mutate source VBOs. */
export async function appendIndexedSouris(g:BufferGeometry,tail:Readonly<Record<string,BufferAttribute>>,p:Pin,signal:AbortSignal){
 const E=g.index,names=Object.keys(p.old);
 if(signal.aborted||!pristine(g)||!E||!(E.array instanceof Uint16Array)||E.itemSize!==1||E.normalized||E.usage!==StaticDrawUsage||
  E.count!==p.indexCount||p.blockedOldRows.length<1||p.blockedOldRows.length>2||
  p.blockedOldRows.some(([a,b])=>a<0||b<=a||b>p.stockRows||a%3!==0||b%3!==0)||p.appendRows<3||p.appendRows>12000||p.stockRows+p.appendRows>65536||p.appendRows%3||p.stockRows%3||p.indexCount%3||
  Object.keys(g.attributes).length!==names.length||names.length<3||Object.keys(tail).length!==Object.keys(p.tail).length+Number(!!p.lookSha)||
  Object.keys(p.tail).some(x=>!Object.hasOwn(p.old,x)))return;
 const att=names.flatMap(key=>{
  const a=g.getAttribute(key),b=tail[key],c=p.old[key],e=p.tail[key];
  if(!(a instanceof BufferAttribute)||a.count!==p.stockRows||a.itemSize!==c.size||!(a.array instanceof kinds[c.type])||
   a.normalized||a.usage!==StaticDrawUsage)return [];
  if(e&&(!b||b.count!==p.appendRows||b.itemSize!==e.size||e.size!==c.size||e.type!==c.type||
   !(b.array instanceof kinds[e.type])||b.normalized||b.usage!==StaticDrawUsage))return [];
  return [{key,a,words:a.array,revision:a.version,b,c,e,bwords:b?.array,brevision:b?.version}];
 });
 if(att.length!==names.length)return;
 const e=E.array,v=E.version,sphere=g.boundingSphere,bbox=g.boundingBox,look=tail.swSiding;
 const la=look?.array,lv=look?.version,bounds=sphere?.clone();
 if(!bounds||!Number.isFinite(bounds.radius)||bounds.radius<=0||!bounds.center.toArray().every(Number.isFinite))return;
 if(p.lookSha&&(!look||!(la instanceof Float32Array)||look.itemSize!==4||look.count!==p.appendRows||
   look.usage!==StaticDrawUsage||look.normalized))return;
 const elements=e.slice(),posbox=bbox?.clone(),lookSnapshot=p.lookSha&&la instanceof Float32Array?la.slice():undefined;
 const snapshots=att.map(x=>({...x,old:x.words.slice() as TypedArray,add:x.e?x.bwords?.slice() as TypedArray:undefined}));
 const equal=(a:ArrayBufferView,b:ArrayBufferView)=>{
   const x=bytes(a),y=bytes(b);return x.length===y.length&&x.every((n,i)=>n===y[i]);
 };
 const current=(exact=false)=>!signal.aborted&&pristine(g)&&g.index===E&&E.array===e&&E.version===v&&E.count===p.indexCount&&
  E.itemSize===1&&!E.normalized&&E.usage===StaticDrawUsage&&g.boundingSphere===sphere&&!!sphere&&
  sphere.center.equals(bounds.center)&&sphere.radius===bounds.radius&&g.boundingBox===bbox&&
  (!bbox||!!posbox&&bbox.equals(posbox))&&Object.keys(g.attributes).length===names.length&&
  (!lookSnapshot||tail.swSiding===look&&look?.array===la&&look?.version===lv&&look.itemSize===4&&
    !look.normalized&&look.usage===StaticDrawUsage&&look.count===p.appendRows&&(!exact||!!la&&equal(lookSnapshot,la)))&&
  (!exact||equal(elements,e))&&snapshots.every(x=>g.getAttribute(x.key)===x.a&&x.a.array===x.words&&x.a.version===x.revision&&
    x.a.count===p.stockRows&&x.a.itemSize===x.c.size&&!x.a.normalized&&x.a.usage===StaticDrawUsage&&(!exact||equal(x.old,x.words))&&
    (!x.e||tail[x.key]===x.b&&x.b.array===x.bwords&&x.b.version===x.brevision&&x.b.count===p.appendRows&&
      x.b.itemSize===x.e.size&&!x.b.normalized&&x.b.usage===StaticDrawUsage&&(!exact||!!x.add&&equal(x.add,x.b.array))));
 const verified=await Promise.all([sha(elements).then(x=>x===p.unsignedIndexSha),...snapshots.map(async x=>
  await sha(x.old)===x.c.sha&&(!x.e||!!x.add&&await sha(x.add)===x.e.sha)),
  lookSnapshot?lookSnapshot.every(Number.isFinite)&&await sha(lookSnapshot)===p.lookSha:!p.lookSha]);
 if(!verified.every(Boolean)||!current(true)||
   !elements.every(x=>x<p.stockRows&&!p.blockedOldRows.some(([a,b])=>x>=a&&x<b)))return;
 const oldPos=snapshots.find(x=>x.key==='position');
 if(!oldPos||oldPos.c.size!==3||!oldPos.add)return;
 const box=posbox??new Box3().setFromBufferAttribute(new BufferAttribute(oldPos.old,3)),v0=new Vector3();
 const after=new BufferAttribute(oldPos.add,3);
 if(box.isEmpty()||![...box.min.toArray(),...box.max.toArray()].every(Number.isFinite))return;
 for(let i=0;i<after.count;i++){v0.fromBufferAttribute(after,i);if(!box.containsPoint(v0)||!bounds.containsPoint(v0))return;}
 const newE=new Uint16Array(elements.length+p.appendRows);newE.set(elements);
 for(let i=0;i<p.appendRows;i++)newE[elements.length+i]=p.stockRows+i;
 const gp=new BufferGeometry();gp.setIndex(new BufferAttribute(newE,1));
 for(const c of snapshots){
  const t=new kinds[c.c.type]((p.stockRows+p.appendRows)*c.c.size);
  t.set(c.old);if(c.add)t.set(c.add,c.old.length);
  gp.setAttribute(c.key,new BufferAttribute(t,c.c.size));
 }
 if(lookSnapshot){
  const t=new Float32Array((p.stockRows+p.appendRows)*4);
  t.set(lookSnapshot,p.stockRows*4);gp.setAttribute('swSiding',new BufferAttribute(t,4,false));
 }
 gp.boundingBox=posbox??null;gp.boundingSphere=bounds;
 const newIndex=gp.index!,destNames=Object.keys(gp.attributes);
 const destinations=destNames.map(key=>{
  const attr=gp.getAttribute(key) as BufferAttribute;
  return {key,attr,array:attr.array,rev:attr.version,size:attr.itemSize};
 });
 const indexRevision=newIndex.version,limitSphere=bounds.clone(),limitBox=posbox?.clone();
 const candidateCurrent=(exact=false)=>!signal.aborted&&pristine(gp)&&gp.index===newIndex&&newIndex.array===newE&&
   newIndex.version===indexRevision&&newIndex.count===elements.length+p.appendRows&&newIndex.itemSize===1&&
   !newIndex.normalized&&newIndex.usage===StaticDrawUsage&&gp.boundingSphere===bounds&&bounds.equals(limitSphere)&&gp.boundingBox===(posbox??null)&&
   (!posbox||!!limitBox&&posbox.equals(limitBox))&&Object.keys(gp.attributes).length===destNames.length&&
   destinations.every(x=>gp.getAttribute(x.key)===x.attr&&x.attr.array===x.array&&x.attr.version===x.rev&&
    x.attr.count===p.stockRows+p.appendRows&&x.attr.itemSize===x.size&&!x.attr.normalized&&x.attr.usage===StaticDrawUsage)&&
   (!exact||elements.every((n,i)=>newE[i]===n)&&newE.subarray(elements.length).every((n,i)=>n===p.stockRows+i)&&destinations.every(({key,array})=>{
    if(key==='swSiding'&&lookSnapshot)return array.subarray(0,p.stockRows*4).every(x=>Object.is(x,0))&&equal(array.subarray(p.stockRows*4),lookSnapshot);
    const source=snapshots.find(x=>x.key===key);
    if(!source||!equal(array.subarray(0,source.old.length),source.old))return false;
    const remainder=array.subarray(source.old.length);
    return source.add?equal(remainder,source.add):remainder.every(x=>Object.is(x,0));
   }));
 return {geometry:gp,sourceCurrent:current,candidateCurrent};
}
