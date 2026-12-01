import {Box3,BufferAttribute,BufferGeometry,Vector3} from 'three';
import runtime from './reference.json' with {type:'json'};
export const SOURIS_JOIN_MATERIAL='pei-road-surface-v3-pavement|mapped-aggregate-b1';
export const SOURIS_JOIN_ROUTE='souris-waterfront-pass';
export const SOURIS_JOIN_PROJECTION:readonly number[]=runtime.opticalProjection;
type Inputs=Readonly<{
 sourceRoad:string,material:string,translation:readonly number[],current:()=>boolean
}>;
type Bank=Readonly<{sha:string,count:number,itemSize:number,constructor:string,normalized:boolean}>;
const known=Object.keys(runtime.cpuBank),pinsByName:Readonly<Record<string,Bank>>=runtime.cpuBank;
const bytes=(a:BufferAttribute['array'])=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const digest=async (b:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),
 x=>x.toString(16).padStart(2,'0')).join('');
function same(a:ArrayLike<number>,b:ArrayLike<number>){
 if(a.length!==b.length)return false;
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
 return true;
}
const corners=runtime.shape.threeVertices.map((v,i)=>i%3===1?runtime.grade:v);
const base=runtime.shape.stockLast.colors.slice(0,3);
const append:Readonly<Record<string,readonly number[]>>={position:corners,normal:[0,1,0,0,1,0,0,1,0],
 color:[...base,...base,...base],roadSurface:runtime.shape.edgeAndMaterial};
const ordinary=(g:BufferGeometry)=>!g.index&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
 !g.morphTargetsRelative&&!Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).length===known.length;
/** The only accepted inputs are the proved ordinary unseated tile and its exact
 * source bank. The original geometry, coordinates, sort and materials are not written. */
export async function prepareSourisCorner(g:BufferGeometry,s:Inputs){
 if(!ordinary(g)||!s.current()||s.sourceRoad!==runtime.sourceRoad||s.material!==SOURIS_JOIN_MATERIAL||
  !same(s.translation,[72500,0,17500])||!globalThis.crypto?.subtle)return;
 const pins:{a:BufferAttribute;name:string;words:BufferAttribute['array'];v:number;hash:string;custody:Uint8Array<ArrayBuffer>}[]=[];
 for(const name of known){
  const a=g.getAttribute(name),k=pinsByName[name];
  if(!(a instanceof BufferAttribute)||(a.array.constructor!==Float32Array&&a.array.constructor!==Int8Array)||
   a.itemSize!==k.itemSize||a.count!==k.count||a.normalized!==k.normalized||a.array.constructor.name!==k.constructor||
   a.array.length!==k.count*k.itemSize)return;
  pins.push({a,name,words:a.array,v:a.version,hash:k.sha,custody:bytes(a.array).slice()});
 }
 const real=()=>s.current()&&ordinary(g)&&pins.every(p=>g.getAttribute(p.name)===p.a&&p.a.array===p.words&&p.a.version===p.v);
 const exact=()=>real()&&pins.every(p=>same(p.custody,bytes(p.words)));
 if(!await Promise.all(pins.map(x=>digest(x.custody))).then(v=>v.every((h,i)=>h===pins[i].hash))||!exact())return;
 const xyz=g.getAttribute('position'),sphere=g.boundingSphere;
 if(!(xyz instanceof BufferAttribute)||!sphere)return;
 const box=new Box3().setFromBufferAttribute(xyz);
 if([0,3,6].some(i=>{const p=new Vector3(corners[i],corners[i+1],corners[i+2]);
  return !sphere.containsPoint(p)||!box.containsPoint(p);}))return;
 const geometry=new BufferGeometry();
 for(const p of pins){
  const a=p.words instanceof Int8Array?new Int8Array(p.words.length+append[p.name].length):new Float32Array(p.words.length+append[p.name].length);
  a.set(p.words);a.set(append[p.name],p.words.length);
  geometry.setAttribute(p.name,new BufferAttribute(a,p.a.itemSize,p.a.normalized));
 }
 geometry.boundingSphere=sphere.clone();geometry.boundingBox=g.boundingBox?.clone()??box.clone();
 return {geometry,exact,current:()=>real()&&sphere===g.boundingSphere&&sphere.equals(geometry.boundingSphere!),
  dispose:()=>geometry.dispose()};
}
