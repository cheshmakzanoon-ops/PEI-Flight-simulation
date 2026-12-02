/** Staging only: build one seven-lane extension of the exact published Q. */
import {Box3,BufferGeometry,BufferAttribute,Vector3,InstancedBufferAttribute,FloatType,StaticDrawUsage} from 'three';
import {rowPins} from './packed-pins.ts';
const PUBLISHED=29916, ADDED=972, WHOLE=PUBLISHED+ADDED;
const model=[1,0,0,0,0,1,0,0,0,0,1,0,-35005.1640625,0,6886.095703125,1] as const;
type Key=keyof typeof rowPins;
type Sculpt='position'|'normal'|'uv'|'mapleArt';
type Tails=Readonly<Record<Sculpt,Float32Array<ArrayBuffer>>>;
const keys=Object.keys(rowPins) as Key[], kS=['position','normal','uv','mapleArt'] as const;
const bytes=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const same=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const sha=async(x:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),c=>c.toString(16).padStart(2,'0')).join('');
const shape=(g:BufferGeometry)=>!g.index&&!g.getIndirect()&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
 !Object.keys(g.morphAttributes).length&&!g.morphTargetsRelative&&Object.keys(g.attributes).length===keys.length;
const abi=(a:unknown,k:Key,n:number):a is BufferAttribute=>a instanceof BufferAttribute&&!(a instanceof InstancedBufferAttribute)&&
 a.count===n&&a.itemSize===rowPins[k].width&&!a.normalized&&a.usage===StaticDrawUsage&&a.gpuType===FloatType&&
 a.array instanceof(rowPins[k].type==='u1'?Uint8Array:Float32Array);
export async function appendPackedFold(g:BufferGeometry,tail:Tails,basis:()=>ArrayLike<number>,signal:AbortSignal){
 const holds=()=>{const m=basis();return !signal.aborted&&m.length===16&&model.every((x,i)=>Object.is(m[i],x));};
 if(!holds()||!shape(g)||Object.keys(tail).length!==kS.length||!kS.every(k=>
  tail[k] instanceof Float32Array&&tail[k].length===ADDED*rowPins[k].width&&tail[k].every(Number.isFinite)))return;
 const pose=g.boundingBox, sphere=g.boundingSphere, box=pose?.clone(), bound=sphere?.clone();
 const old=keys.map(k=>{const a=g.getAttribute(k);return abi(a,k,PUBLISHED)?{k,a,v:a.version,data:a.array,signed:a.array.slice()}:undefined;});
 if(!old.every(o=>o!==undefined))return;
 const raw=kS.map(k=>tail[k].slice()), t=Object.fromEntries(kS.map((k,i)=>[k,raw[i]])) as Tails;
 const original=(deep=false)=>holds()&&shape(g)&&g.boundingBox===pose&&g.boundingSphere===sphere&&(!box||box.equals(pose!))&&
  (!bound||bound.equals(sphere!))&&old.every(({k,a,v,data,signed})=>g.getAttribute(k)===a&&abi(a,k,PUBLISHED)&&
   a.version===v&&a.array===data&&(!deep||same(bytes(signed),bytes(data))));
 const proofs=await Promise.all([...old.map(o=>sha(bytes(o.signed).slice()).then(x=>x===rowPins[o.k].prefix)),
  ...kS.map(k=>sha(bytes(t[k]).slice()).then(x=>x===rowPins[k].tail))]);
 if(!proofs.every(Boolean)||!original(true))return;
 // The same MaplearT float4 lane is disjoint by vertex interval and sign.
 for(let i=0;i<ADDED*4;i+=12){
  const [kind,scope,bay,from]=t.mapleArt.subarray(i,i+4);
  if(!Number.isInteger(kind)||kind<1||kind>5||!Number.isInteger(bay)||bay<0||!(scope===1&&from===14325&&bay<2||scope===2&&from===14337&&bay<4))return;
  for(let j=0;j<8;j++)if(t.mapleArt[i+4+j]!==t.mapleArt[i+j%4])return;
 }
 const p=old.find(o=>o.k==='position')!, extent=box??new Box3().setFromBufferAttribute(p.a), x=new Vector3();
 for(let i=0;i<t.position.length;i+=3){x.fromArray(t.position,i);if(!extent.containsPoint(x)||bound&&!bound.containsPoint(x))return;}
 const out=new BufferGeometry();
 for(const o of old){
  const width=rowPins[o.k].width, u=o.data instanceof Uint8Array?new Uint8Array(WHOLE*width):new Float32Array(WHOLE*width);
  u.set(o.signed);
  if(Object.hasOwn(t,o.k))u.set(t[o.k as Sculpt],o.signed.length);
  out.setAttribute(o.k,new BufferAttribute(u,width,false));
 }
 out.boundingBox=box??null;out.boundingSphere=bound??null;
 const got=keys.map(k=>{const a=out.getAttribute(k)as BufferAttribute;return {k,a,v:a.version,data:a.array,copy:bytes(a.array).slice()};});
 const valid=(deep=false)=>original(deep)&&shape(out)&&out.boundingBox===(box??null)&&out.boundingSphere===(bound??null)&&
  got.every(({k,a,v,data,copy})=>out.getAttribute(k)===a&&a.array===data&&a.version===v&&abi(a,k,WHOLE)&&(!deep||same(bytes(data),copy)));
 const final=await Promise.all(got.map(({k,copy})=>sha(copy).then(x=>x===rowPins[k].whole)));
 if(!final.every(Boolean)||!valid(true)){out.dispose();return;}
 return {geometry:out,valid};
}
