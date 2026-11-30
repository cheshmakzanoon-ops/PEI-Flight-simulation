import {BufferAttribute,ClampToEdgeWrapping,DataTexture,LinearFilter,NoColorSpace,PlaneGeometry,RGBAFormat,UnsignedByteType,Vector4}from'three';
import type {GroundOffer}from'../kensington/ground-owner.ts';
import {LOT_GROUND,spliceLotGround,type GroundSource}from'./lot-ground.ts';

export const DORMANT_NORMAL=Object.freeze({key:'normal' as const,size:3,count:12769,type:Float32Array,
 sha256:'25c0b802f5de393db35a237c1df4fa7cb66db176d9d923248c40c231bd906f11'});
const schema=Object.freeze([...LOT_GROUND.lanes,DORMANT_NORMAL]);
export type LaneName=(typeof schema)[number]['key'];
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
function sameBytes(a:Uint8Array,b:Uint8Array){
 if(a.byteLength!==b.byteLength)return false;
 for(let i=0;i<a.byteLength;i++)if(a[i]!==b[i])return false;
 return true;
}
const u8=(q:BufferAttribute)=>new Uint8Array(q.array.buffer,q.array.byteOffset,q.array.byteLength);
const f64Word=(x:number)=>{
 const b=new ArrayBuffer(8);const d=new DataView(b);
 d.setFloat64(0,x,false);return d.getBigUint64(0,false).toString(16).padStart(16,'0');
};
const read=(o:GroundOffer,key:LaneName)=>key==='index'?o.geometry.index:o.geometry.getAttribute(key);
const num=(n:number|undefined)=>n!==undefined&&Number.isFinite(n)?n:null;
function current(o:GroundOffer){
 try{return o.current();}catch{return false;}
}
export function describeV3Receiver(o:GroundOffer|undefined){
 if(!o)return undefined;
 const {geometry:g,mesh:m}=o,keys=Object.keys(g.attributes).sort();
 const x=g instanceof PlaneGeometry?g.parameters:undefined;
 const matrix=[...m.matrixWorld.elements],local=[...m.matrix.elements];
 return Object.freeze({
  expectedOwner:'10-12',type:g.type,isExactPlaneConstructor:g.constructor===PlaneGeometry,subdiv:m.userData.subdiv,
  worldRegistryCurrent:current(o),ownerMeshId:m.id,ownerGeometryId:g.id,ownerMaterialUUID:o.material.uuid,
  sameMeshGeometry:m.geometry===g,sameMaterial:m.material===o.material,visible:m.visible,
  matrixF64:Object.freeze(matrix.map(num)),matrixF64Hex:Object.freeze(matrix.map(f64Word)),
  localMatrixF64Hex:Object.freeze(local.map(f64Word)),exactOldF64:same(matrix,LOT_GROUND.matrix),
  position:Object.freeze(m.position.toArray()),cpuAttributeKeys:Object.freeze(keys),
  dimensions:x?Object.freeze([x.width,x.height,x.widthSegments,x.heightSegments]):undefined,
  cpuLanes:Object.freeze(schema.map(({key})=>{
   const a=read(o,key),attr=a instanceof BufferAttribute;
   return Object.freeze({name:key,present:!!a,noninterleaved:attr,
    arrayType:a?.array.constructor.name,count:a?.count,bytes:a?.array.byteLength,components:a?.itemSize,
    normalized:a?.normalized,version:attr?num(a.version):null});
  })),
  extraMorphKeys:Object.freeze(Object.keys(g.morphAttributes)),drawGroups:g.groups.length,
  indirect:!!g.indirect,range:Object.freeze([g.drawRange.start,g.drawRange.count===Infinity?'all':g.drawRange.count])
 });
}
type View=NonNullable<ReturnType<typeof describeV3Receiver>>;
type Slot=Readonly<{name:LaneName;attribute:BufferAttribute;array:BufferAttribute['array'];version:number}>;
export type V3ReceiverEpoch=Readonly<{initial:View;slots:readonly Slot[];why:(offer:GroundOffer|undefined)=>string|undefined}>;
type Inspect=Readonly<{ok:false;reason:string;seen:View|undefined}>|Readonly<{ok:true;epoch:V3ReceiverEpoch}>;
/** This is only an observed CPU shape, not enrollment. Host must collect
 * fresh exact native P/UV/E on this exact epoch and then prove all hashes.
 * BufferAttribute.version is an observed clock, never a historical delta. */
export function observeV3Receiver(o:GroundOffer|undefined):Inspect{
 const seen=describeV3Receiver(o);
 const no=(reason:string)=>({ok:false as const,reason,seen});
 if(!o||!seen)return no('no registry offer for exact N112 receiver');
 const {geometry:g,mesh:m,material}=o;
 if(!current(o)||m.geometry!==g||m.material!==material||!m.visible)return no('original world offer/current owner lost');
 if(!seen.exactOldF64)return no('current old F64 receiver anchor differs');
 if(!(g instanceof PlaneGeometry)||Object.getPrototypeOf(g)!==PlaneGeometry.prototype||m.userData.subdiv!==112||
    g.parameters.widthSegments!==112||g.parameters.heightSegments!==112||
    ![g.parameters.width,g.parameters.height].every(x=>Number.isFinite(x)&&x>0))
  return no('not the original R187 rotated N112 PlaneGeometry');
 if(!same(seen.cpuAttributeKeys,['normal','position','uv'])||seen.extraMorphKeys.length||
    g.groups.length||g.indirect||g.drawRange.start!==0||g.drawRange.count!==Infinity)
  return no('CPU geometry topology/role roster differs from the stock PlaneGeometry including dormant normal');
 const slots:Slot[]=[];
 for(const q of schema){
  const attr=read(o,q.key);
  if(!(attr instanceof BufferAttribute)||!(attr.array instanceof q.type)||attr.normalized||attr.count!==q.count||
     attr.itemSize!==q.size||!Number.isSafeInteger(attr.version)||attr.version<0)return no('invalid CPU lane '+q.key);
  slots.push(Object.freeze({name:q.key,attribute:attr,array:attr.array,version:attr.version}));
 }
 const why=(next:GroundOffer|undefined)=>{
  if(!next||!current(next)||!current(o))return 'lost original World.kensingtonGroundOwner custody';
  if(next.mesh!==m||next.geometry!==g||next.material!==material||m.geometry!==g||m.material!==material)return 'old mesh/geometry/material identity drift';
  if(!same(m.matrixWorld.elements,LOT_GROUND.matrix)||!same(m.matrix.elements.map(f64Word),seen.localMatrixF64Hex))return 'old F64 world/local matrix drift';
  if(!same(Object.keys(g.attributes).sort(),seen.cpuAttributeKeys)||Object.keys(g.morphAttributes).length||
     g.groups.length||g.indirect||g.drawRange.start!==0||g.drawRange.count!==Infinity)return 'old CPU lane roster/range drift';
  for(let i=0;i<slots.length;i++){
   const z=slots[i],q=schema[i],a=read(next,z.name);
   if(a!==z.attribute||a?.array!==z.array||a.itemSize!==q.size||a.count!==q.count||a.normalized)
    return 'old typed lane identity/layout drift '+z.name;
   if(a.version!==z.version)return 'old actual lane version drift '+z.name+' from '+z.version+' to '+a.version;
  }
 };
 return {ok:true,epoch:Object.freeze({initial:seen,slots:Object.freeze(slots),why})};
}
async function digest(x:Uint8Array){
 const raw=Uint8Array.from(x);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),v=>v.toString(16).padStart(2,'0')).join('');
}
export type NativeCPUWitness=Readonly<{name:'position'|'uv'|'index';raw:Uint8Array;version:number}>;
/** Narrow V3 successor to the artist's detached buffer-only adapter;
 * source, chart, topology and radiometric code do not change. Only V3's
 * existing CPU-but-inactive normal lane and acquired version epoch differ. */
export async function prepareV3Receiver(epoch:V3ReceiverEpoch,offer:()=>GroundOffer|undefined,native:readonly NativeCPUWitness[],
 actual:GroundSource,chart:Uint8Array){
 const first=epoch.why(offer());if(first)throw Error(first);
 if(chart.byteLength!==262144)throw Error('bad chart extent');
 const expanded=spliceLotGround(actual);
 if(!expanded)throw Error('exact native source rejected by sealed chart splice');
 if(native.length!==3)throw Error('incomplete native P/UV/E witness');
 const copiedChart=Uint8Array.from(chart);
 const own=epoch.slots.map(a=>Uint8Array.from(u8(a.attribute)));
 for(let j=0;j<native.length;j++){
  const n=native[j],slot=epoch.slots[j];
  if(n.name!==slot.name||n.version!==slot.version||!sameBytes(n.raw,own[j]))throw Error('native/live CPU epoch mismatch '+slot.name);
 }
 const encoder=new TextEncoder();
 const [checked,mask,V,F]=await Promise.all([
  Promise.all(own.map(digest)),digest(copiedChart),digest(encoder.encode(actual.vertexShader)),digest(encoder.encode(actual.fragmentShader))]);
 const lost=epoch.why(offer());if(lost)throw Error(lost);
 for(let j=0;j<schema.length;j++){
  if(checked[j]!==schema[j].sha256)throw Error('original CPU '+schema[j].key+' bytes hash differs '+checked[j]);
  if(!sameBytes(own[j],u8(epoch.slots[j].attribute)))throw Error('CPU bytes mutated during verification '+schema[j].key);
 }
 if(mask!==LOT_GROUND.chartSHA256)throw Error('sealed PNG-free lot chart hash differs '+mask);
 if(V!==LOT_GROUND.linked.vertex||F!==LOT_GROUND.linked.fragment)throw Error('sealed actual live linked source hash differs '+V+'/'+F);
 const [w,h]=LOT_GROUND.dimensions;
 const tex=new DataTexture(copiedChart,w,h,RGBAFormat,UnsignedByteType,undefined,
  ClampToEdgeWrapping,ClampToEdgeWrapping,LinearFilter,LinearFilter,1,NoColorSpace);
 tex.flipY=false;tex.generateMipmaps=false;tex.unpackAlignment=1;tex.premultiplyAlpha=false;
 tex.name='Detached Kensington lot-ground chart';tex.needsUpdate=true;
 const uniforms=Object.freeze({kgLotMask:Object.freeze({value:tex}),kgLotBox:Object.freeze({value:new Vector4(...LOT_GROUND.box)}),
  kgLotGain:Object.freeze({value:0 as const})});
 let disposed=false;
 return Object.freeze({linkedReference:expanded,uniforms,
  sha:Object.freeze({cpu:Object.freeze(checked),names:Object.freeze(schema.map(q=>q.key)),mask,V,F}),
  stockNormalStill:()=>!disposed&&sameBytes(own[3],u8(epoch.slots[3].attribute)),
  dispose(){if(!disposed){disposed=true;tex.dispose();}}
 });
}
