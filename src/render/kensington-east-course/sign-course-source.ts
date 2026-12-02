/** Read-only source authorization for the archived East ribbon and its draw ABI. */
import {BufferAttribute,BufferGeometry,FloatType,InstancedBufferAttribute,StaticDrawUsage} from 'three';
import {eastRoadSource as proof} from './exact-road-slice.ts';
export const eastLanePins={position:proof.position,color:'ec4ea0a32c92f24b63956eb3391e043b5d6be8e71e6963e81f2ef2fa673f5f42',
 normal:'979a9eeaa2e729b6f4459df5cbf80503d9aa4825a8836dcf3d960aa8ca584009',roadSurface:'a38a02d9d4e31ec6f891d596e0e3ea0c9a0d3860b79b5f9a23de315457009f72'}as const;
const rows=[['position',3,Float32Array],['color',3,Float32Array],['normal',3,Float32Array],['roadSurface',2,Int8Array]]as const;
const raw=(x:ArrayBufferView)=>new Uint8Array(x.buffer,x.byteOffset,x.byteLength);
export const sha256=async(x:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),
 v=>v.toString(16).padStart(2,'0')).join('');
const eq=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export async function signEastRoad(g:BufferGeometry,transform:()=>readonly number[],signal:AbortSignal){
 const structure=()=>{
  const m=transform();
  return !signal.aborted&&m.length===16&&proof.model.every((v,i)=>Object.is(v,m[i]))&&
   g.index===null&&!g.getIndirect()&&!g.groups.length&&!Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).length===4&&
   g.drawRange.start===0&&g.drawRange.count===Infinity;
 };
 const abi=(a:unknown,[name,width,type]:typeof rows[number]):a is BufferAttribute=>a instanceof BufferAttribute&&
  !(a instanceof InstancedBufferAttribute)&&a.count===proof.rowCount&&a.itemSize===width&&a.array instanceof type&&
  a.normalized===(name==='roadSurface')&&a.gpuType===FloatType&&a.usage===StaticDrawUsage;
 if(!structure())return;
 const data=rows.map((key)=>{const a=g.getAttribute(key[0]);return abi(a,key)?{key,a,array:a.array,version:a.version}:undefined;});
 if(!data.every(x=>x!==undefined))return;
 let copies:Uint8Array<ArrayBuffer>[]|undefined=data.map(x=>raw(x.array).slice());
 const live=()=>structure()&&data.every(({key,a,array,version})=>g.getAttribute(key[0])===a&&a.array===array&&a.version===version&&abi(a,key));
 const exact=()=>live()&&!!copies&&data.every(({array},i)=>eq(raw(array),copies![i]));
 const sides=[127,129,127,127,129,129]; // 129 is stored Int8 -127.
 for(let i=proof.first;i<proof.limit;i++)if(copies[3][i*2]!==sides[(i-proof.first)%6]||copies[3][i*2+1]!==64)return;
 const input=copies[0].slice(proof.first*12,proof.limit*12);
 const [sig,span]=await Promise.all([Promise.all(copies.map(sha256)),sha256(input)]);
 if(!exact()||span!==proof.span||!sig.every((x,i)=>x===eastLanePins[rows[i][0]]))return;
 return {proof,live,exact,seal(){if(!exact())return false;copies=undefined;return true;}};
}
