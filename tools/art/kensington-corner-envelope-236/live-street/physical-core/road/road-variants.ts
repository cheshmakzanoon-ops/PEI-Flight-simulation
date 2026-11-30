import {BufferAttribute,BufferGeometry,FloatType,Matrix4,REVISION} from 'three';
import proof from './ABI/ROAD-ABI.json' with {type:'json'};
const specs=[['position',3,Float32Array],['normal',3,Float32Array],['color',3,Float32Array],['roadSurface',2,Int8Array]] as const;
const bytes=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const digest=async(a:ArrayBufferView)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(bytes(a)))),x=>x.toString(16).padStart(2,'0')).join('');
type Part=keyof typeof proof.hashes;
export type RoadVariantOffer=Readonly<{geometry:BufferGeometry;world:Matrix4;load:(p:Part,signal:AbortSignal)=>Promise<ArrayBuffer|undefined>}>;
const order=['road-retained-u16.bin','recut-neutral-position.bin','physical-position.bin','recut-color.bin','recut-normal.bin','recut-snorm-f32.bin'] as const;
const copy=(a:ArrayBufferView)=>bytes(a).slice();
const same=(A:ArrayBufferView,B:Uint8Array)=>bytes(A).length===B.length&&bytes(A).every((v,i)=>B[i]===v);
const exact=(w:Matrix4)=>w.elements.every((x,k)=>Object.is(x,proof.roadMatrix[k]));
/** Geometry preparation only. Never changes the gameplay owner, bake, or shader.
 * New leaves do not carry the V9 vertex-ID material. Native gates must prove
 * the stock program/alpha/depth and exact authored scope separately. */
export async function prepareRoadVariants(o:RoadVariantOffer,signal=new AbortController().signal){
 const p=o.geometry;
 const layout=()=>exact(o.world)&&!p.index&&!p.indirect&&!p.groups.length&&!Object.keys(p.morphAttributes).length&&
  p.drawRange.start===0&&p.drawRange.count===Infinity&&Object.keys(p.attributes).length===specs.length;
 if(REVISION!=='187'||!globalThis.crypto?.subtle||signal.aborted||!layout())return;
 const attrs=specs.map(([name,size,Ctor])=>{
  const a=p.getAttribute(name);
  if(!(a instanceof BufferAttribute)||!(a.array instanceof Ctor)||a.count!==proof.originalDrawVertices||
    a.itemSize!==size||a.gpuType!==FloatType||a.normalized!==(name==='roadSurface'))return;
  const view=a.array,words=copy(view),version=a.version;
  return {name,size,a,view,words,version};
 });
 if(attrs.some(x=>!x))return;
 const source=attrs as NonNullable<typeof attrs[number]>[];
 const still=()=>!signal.aborted&&layout()&&source.every(x=>p.getAttribute(x.name)===x.a&&x.a.array===x.view&&x.a.version===x.version&&
   x.a.gpuType===FloatType&&x.a.count===proof.originalDrawVertices&&x.a.normalized===(x.name==='roadSurface')&&x.a.itemSize===x.size);
 const all=await Promise.all(source.map(x=>digest(x.words)));
 if(!still()||!all.every((h,i)=>h===proof.sourceSHA256[source[i].name]))return;
 const packed=await Promise.all(order.map(async k=>{
  const b=await o.load(k,signal);if(!b)return;
  const data=b.slice(0);
  if(await digest(new Uint8Array(data))!==proof.hashes[k])return;
  return data;
 }));
 if(!still()||packed.some(x=>!x)||!source.every(q=>same(q.view,q.words)))return;
 const [I,N,P,C,F,S]=packed as ArrayBuffer[];
 const e=new Uint16Array(I),neutralP=new Float32Array(N),physicalP=new Float32Array(P),
  color=new Float32Array(C),normal=new Float32Array(F),surface=new Float32Array(S);
 const size=proof.replacementVertices;
 if(e.length!==9234||!e.every((v,i)=>v===(i<1914?i:i+24))||neutralP.length!==size*3||
  physicalP.length!==size*3||color.length!==size*3||normal.length!==size*3||surface.length!==size*2||
  !physicalP.every((v,i)=>Number.isFinite(v)&&(i%3===1?v<=neutralP[i]+2e-6:v===neutralP[i]))||
  !surface.every((x,i)=>Number.isFinite(x)&&(i%2===1?x===Math.fround(64/127):x>=-1.000001&&x<=1.000001)))return;
 const retained=new BufferGeometry();
 for(const x of source)retained.setAttribute(x.name,x.a.clone());
 retained.setIndex(new BufferAttribute(e,1));
 retained.boundingSphere=p.boundingSphere?.clone()??null;
 const make=(P:Float32Array)=>{
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(P,3));
  g.setAttribute('color',new BufferAttribute(color.slice(),3));
  g.setAttribute('normal',new BufferAttribute(normal.slice(),3));
  g.setAttribute('roadSurface',new BufferAttribute(surface.slice(),2));
  g.computeBoundingSphere();return g;
 };
 const neutral=make(neutralP),physical=make(physicalP);
 let closed=false;
 return Object.freeze({retained,neutral,physical,still:()=>!closed&&still(),stats:proof,
  dispose(){if(closed)return;closed=true;retained.dispose();neutral.dispose();physical.dispose();}});
}
