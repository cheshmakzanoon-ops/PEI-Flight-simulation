import {BufferAttribute, BufferGeometry, FloatType, InstancedBufferAttribute, StaticDrawUsage} from 'three';
import {MAPLE} from './maple-asphalt-shader.ts';
import {R_LANES} from './maple-road-pins.ts';
const layout=(g:BufferGeometry)=>!g.index&&!g.getIndirect()&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
 !Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).length===4;
const row=[['position',3,Float32Array,false],['color',3,Float32Array,false],['normal',3,Float32Array,false],['roadSurface',2,Int8Array,true]] as const;
const view=(x:ArrayBufferView)=>new Uint8Array(x.buffer,x.byteOffset,x.byteLength);
const same=(x:Uint8Array,y:Uint8Array)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
export async function roadDigest(x:Uint8Array<ArrayBuffer>){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),p=>p.toString(16).padStart(2,'0')).join('');
}
export async function signRoadFinish(g:BufferGeometry,matrix:()=>readonly number[],signal:AbortSignal){
 const shape=()=>{const m=matrix();return !signal.aborted&&layout(g)&&m.length===16&&MAPLE.model.every((x,i)=>Object.is(x,m[i]));};
 const valid=(a:unknown,[,width,type,normalized]:typeof row[number]):a is BufferAttribute=>
  a instanceof BufferAttribute&&!(a instanceof InstancedBufferAttribute)&&a.itemSize===width&&a.count===MAPLE.rows&&a.array instanceof type&&
  a.normalized===normalized&&a.gpuType===FloatType&&a.usage===StaticDrawUsage;
 if(!shape())return;
 const snapshot=row.map(k=>{const a=g.getAttribute(k[0]);return valid(a,k)?{key:k,a,arr:a.array,v:a.version,bytes:view(a.array).slice()}:undefined;});
 if(!snapshot.every(x=>x!==undefined))return;
 let copies:Uint8Array<ArrayBuffer>[]|null=snapshot.map(x=>x.bytes);
 // Retain only identities/versions after the one true Begin, not duplicate road banks.
 const base=snapshot.map(({key,a,arr,v})=>({key,a,arr,v}));
 const live=()=>shape()&&base.every(({key,a,arr,v})=>g.getAttribute(key[0])===a&&a.array===arr&&a.version===v&&valid(a,key));
 const deep=()=>live()&&copies!==null&&base.every(({arr},i)=>same(view(arr),copies![i]));
 const expectedSides=[127,-127,127,127,-127,-127];
 const p=copies[0], y=copies[3];
 for(let i=MAPLE.start;i<MAPLE.end;i++)if((y[i*2]<<24>>24)!==expectedSides[(i-MAPLE.start)%6]||y[i*2+1]!==64)return;
 const [banks,span]=await Promise.all([Promise.all(copies.map(roadDigest)),roadDigest(p.slice(MAPLE.start*12,MAPLE.end*12))]);
 if(!deep()||span!==MAPLE.span||banks.some((x,i)=>x!==R_LANES[row[i][0]]))return;
 return {live,deep,span,position:banks[0],seal(){if(!deep())return false;copies=null;return true;}};
}
