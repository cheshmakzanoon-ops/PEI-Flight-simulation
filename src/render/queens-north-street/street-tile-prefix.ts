import {Box3,BufferAttribute,BufferGeometry,StaticDrawUsage,Vector3} from 'three';

const TYPES={Float32Array,Uint8Array,Int16Array};
type Kind=keyof typeof TYPES;
type Bank=Readonly<{type:Kind;size:number;sha:string}>;
export type StreetTilePin=Readonly<{
  rows:number;
  appendedRows:number;
  before:Readonly<Record<string,Bank>>;
  tail:Readonly<Record<string,Bank>>;
  appearance?:Readonly<{sha:string;upperStyle?:5}>;
  affectedFaces:readonly Readonly<{begin:number;end:number}>[];
}>;
type Tail=Readonly<Record<string,BufferAttribute>>;
const sha=async(a:ArrayBufferView<ArrayBufferLike>)=>Array.from(
 new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(a.buffer,a.byteOffset,a.byteLength).slice())),
 v=>v.toString(16).padStart(2,'0')).join('');
const shape=(a:unknown,bank:Bank,rows:number):a is BufferAttribute=>
 a instanceof BufferAttribute&&a.count===rows&&a.itemSize===bank.size&&!a.normalized&&a.usage===StaticDrawUsage&&
 a.array instanceof TYPES[bank.type]&&a.array.buffer instanceof ArrayBuffer;
const pristine=(s:BufferGeometry)=>s.index===null&&s.getIndirect()===null&&!s.groups.length&&!Object.keys(s.morphAttributes).length&&
 s.drawRange.start===0&&s.drawRange.count===Infinity;

/** Build an optional same-tile candidate while retaining all original bytes.
 * Work is never installed here. A caller still needs the exact source identity,
 * a compatible shader, and a visible application-level verification. */
export async function prepareStreetTilePrefix(base:BufferGeometry,tail:Tail,pin:StreetTilePin,signal:AbortSignal){
 const names=Object.keys(pin.before);
 if(signal.aborted||!pristine(base)||!Number.isSafeInteger(pin.rows)||!Number.isSafeInteger(pin.appendedRows)||pin.rows>250000||pin.appendedRows>48000||pin.rows<=0||pin.rows%3!==0||pin.appendedRows<=0||pin.appendedRows%3!==0||
   !names.includes('position')||!names.includes('topFlag')||Object.keys(base.attributes).length!==names.length||
   Object.keys(tail).length!==Object.keys(pin.tail).length+Number(!!pin.appearance)||!pin.tail.position||!pin.tail.topFlag)return;
 if(pin.affectedFaces.some(({begin,end},i)=>begin<0||end>pin.rows||begin%3!==0||end%3!==0||end<=begin||
   (i!==0&&begin<pin.affectedFaces[i-1].end)))return;
 const bank=names.flatMap(name=>{
  const input=base.getAttribute(name),old=pin.before[name],newPin=pin.tail[name],add=tail[name];
  if(!shape(input,old,pin.rows)||newPin&&(old.type!==newPin.type||old.size!==newPin.size||!shape(add,newPin,pin.appendedRows)))return [];
  return [{name,input,before:input.array,version:input.version,old,newPin,add,tailVersion:add?.version,tailArray:add?.array}];
 });
 if(bank.length!==names.length||Object.keys(pin.tail).some(n=>!names.includes(n)))return;
 const look=tail.r1538Look,la=look?.array,lv=look?.version;
 if(pin.appearance&&(!shape(look,{size:4,type:'Float32Array',sha:pin.appearance.sha},pin.appendedRows)||!la))return;
 const exact=()=>!signal.aborted&&pristine(base)&&(!pin.appearance||tail.r1538Look===look&&look.array===la&&look.version===lv)&&bank.every(q=>base.getAttribute(q.name)===q.input&&q.input.version===q.version&&q.input.array===q.before&&
   (!q.newPin||tail[q.name]===q.add&&q.add?.version===q.tailVersion&&q.add?.array===q.tailArray));
 const verified=await Promise.all(bank.map(async({input,old,newPin,add})=>
  await sha(input.array)===old.sha&&(!newPin||await sha(add.array)===newPin.sha)));
 if(pin.appearance&&(!la||await sha(la)!==pin.appearance.sha))return;
 if(!verified.every(Boolean)||!exact())return;
 const allowed=base.boundingBox??new Box3().setFromBufferAttribute(bank.find(q=>q.name==='position')!.input);
 const sphere=base.boundingSphere;
 const extra=tail.position;
 if(!sphere||sphere.radius<=0||allowed.isEmpty()||pin.before.position.size!==3||pin.before.topFlag.size!==1)return;
 const v=new Vector3();
 for(const f of pin.affectedFaces)for(let i=f.begin;i<f.end;i++)
  if(base.getAttribute('topFlag').getX(i)!==0)return;
 for(let i=0;i<pin.appendedRows;i++){
  v.fromBufferAttribute(extra,i);
  if(!allowed.containsPoint(v)||!sphere.containsPoint(v)||tail.topFlag.getX(i)!==0)return;
  if(pin.appearance){
   const [role,f,mullion,w]=[look.getX(i),look.getY(i),look.getZ(i),look.getW(i)];
   const first=i-i%3;
   if(![1,2,3].includes(role)||!Number.isInteger(f)||f<0||f>(pin.appearance.upperStyle??3)||!(mullion===-1||mullion>=.13&&mullion<=.87)||w!==0||
     look.getX(first)!==role||look.getY(first)!==f||look.getZ(first)!==mullion)return;
  }
 }
 const geometry=new BufferGeometry();
 for(const q of bank){
  const a=new TYPES[q.old.type](q.old.size*(pin.rows+pin.appendedRows));
  a.set(q.before);
  if(q.newPin)a.set(q.add.array,q.before.length);
  geometry.setAttribute(q.name,new BufferAttribute(a,q.old.size,false));
 }
 if(la&&pin.appearance){
  const optics=new Float32Array(4*(pin.rows+pin.appendedRows));
  optics.set(la,pin.rows*4);geometry.setAttribute('r1538Look',new BufferAttribute(optics,4,false));
 }
 geometry.boundingBox=base.boundingBox?.clone()??null;geometry.boundingSphere=sphere.clone();
 return {geometry,sourceCurrent:exact};
}
