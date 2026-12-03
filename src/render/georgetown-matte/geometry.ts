import {BufferAttribute,BufferGeometry} from 'three';

const dimensions={color:3,facadeStyle:1,normal:3,position:3,topFlag:1,uv:2} as const;
const sourceSHA={
 color:'5a2875f5bacf8d483a780a68a1fd14e70e177cd3ccb03677d8bcfc2d41a4ccd7',
 facadeStyle:'769c21e08897c5a96c84897ea30fdd725a8d32c6209561347c3efe8112692d69',
 normal:'dc8e36e3ae3b92510cc61104022c5af14478e2df17cabe92078495d77a6a316f',
 position:'c1ba6a09ceaa872d14c5b420784bb18b733340ccfd4d744a9817dd240e64e8d6',
 topFlag:'4e6fa46892a48bc7dc0994b924641536a9f10d59f8e41695c3305ee2ad39cbda',
 uv:'b6decc727fd02a2ba7dd914b02f8461d298855bb03743986fca0740bd35f7061',
} as const;
export const baseRows=31179,matteRows=876;
export const visibleWalls=[[29007,29013],[29025,29031]] as const;
const indexSHA='23e2894bf16607dbb4a08aef4cd6c7b149ed8753c496d634d2da9bca6c78ff49';
type Lane=keyof typeof dimensions;
const names=Object.keys(dimensions) as Lane[];
type Pack=Readonly<Record<Exclude<Lane,'facadeStyle'|'topFlag'>,Float32Array>>;
export const sha=async(x:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),v=>v.toString(16).padStart(2,'0')).join('');
const raw=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
export const coldLayout=(g:BufferGeometry)=>g.index===null&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity;
export function buildColdIndex(){
 const out=new Uint16Array(baseRows-12+matteRows);let i=0;
 for(let v=0;v<baseRows;v++)if(!visibleWalls.some(([a,b])=>v>=a&&v<b))out[i++]=v;
 for(let v=0;v<matteRows;v++)out[i++]=baseRows+v;
 return out;
}
/** Retain original vertex IDs so existing School and facade clauses are unchanged. */
export async function makeColdGeometry(old:BufferGeometry,pack:Pack,live:()=>boolean){
 return makeMatteGeometry(old,pack,()=>live()&&coldLayout(old),buildColdIndex(),indexSHA);
}
/** The given layout and prepared element recipe must remain true across admission. */
export async function makeMatteGeometry(old:BufferGeometry,pack:Pack,live:()=>boolean,ix:Uint16Array,expectedIndex:string){
 if(Object.keys(old.attributes).length!==names.length||!live())return;
 const copies:Uint8Array<ArrayBuffer>[]=[];
 const pins:{key:Lane;a:BufferAttribute;size:number;array:BufferAttribute["array"];version:number}[]=[];
 for(const key of names){
  const size=dimensions[key],a=old.getAttribute(key);
  if(!(a instanceof BufferAttribute)||a.count!==baseRows||a.itemSize!==size||a.normalized||
     !(a.array instanceof (key==='facadeStyle'?Uint8Array:Float32Array))||a.array.length!==baseRows*size)return;
  pins.push({key,a,size,array:a.array,version:a.version});
  copies.push(raw(a.array).slice());
 }
 const current=()=>live()&&Object.keys(old.attributes).length===names.length&&pins.every(p=>
  old.getAttribute(p.key)===p.a&&p.a.array===p.array&&p.a.version===p.version&&
  p.a.count===baseRows&&p.a.itemSize===p.size&&!p.a.normalized);
 const authentic=await Promise.all([sha(raw(ix).slice()).then(h=>h===expectedIndex),...pins.map((p,i)=>sha(copies[i]).then(h=>h===sourceSHA[p.key]))]);
 if(!authentic.every(Boolean)||!current())return;
 const geometry=new BufferGeometry();
 for(let i=0;i<pins.length;++i){
  const {key,size}=pins[i],copy=copies[i];
  const cls=key==='facadeStyle'?Uint8Array:Float32Array,a=new cls((baseRows+matteRows)*size);
  raw(a).set(copy);
  if(key!=='topFlag'&&key!=='facadeStyle')raw(a).set(raw(pack[key]),copy.byteLength);
  geometry.setAttribute(key,new BufferAttribute(a,size));
 }
 copies.length=0;
 geometry.setIndex(new BufferAttribute(ix,1));
 return {geometry,current};
}
