/** Exact old road and terrain admission; this module never renders or installs an owner. */
import {BufferGeometry,BufferAttribute,Mesh,Vector3,type Material} from 'three';
import {PINS} from './geometry-custody.ts';
import {leaseOriginalRuntimeGround} from './ground-host.ts';
const keys=['position','normal','color','roadSurface'] as const;
type K=(typeof keys)[number];
type FourBytes=Readonly<Record<K,ArrayBuffer>>;
type RMesh=Mesh<BufferGeometry,Material>;
type Gate=Readonly<{source:()=>unknown;epoch:()=>unknown;eligible:()=>boolean;ground:()=>RMesh|undefined}>;
type Snap=Readonly<{a:BufferAttribute;bytes:Float32Array|Int8Array|Uint16Array;version:number;arity:number;norm:boolean}>;
const deepEqual=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((v,k)=>Object.is(v,b[k]));
const noGroups=(g:BufferGeometry)=>g.drawRange.start===0&&g.drawRange.count===Infinity&&!g.indirect&&!g.groups.length&&!Object.keys(g.morphAttributes).length;
const toBytes=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const digest=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
const freezeBytes=(a:ArrayBufferView):Uint8Array<ArrayBuffer>=>Uint8Array.from(toBytes(a));
function identicalBytes(frozen:Uint8Array,source:ArrayBufferView){
 const now=toBytes(source);
 if(frozen.length!==now.length)return false;
 for(let i=0;i<frozen.length;i++)if(now[i]!==frozen[i])return false;
 return true;
}
function snap(x:unknown,c:{new(a:number):Snap['bytes']},width:number,size:number,norm:boolean):Snap|undefined{
 if(!(x instanceof BufferAttribute)||!(x.array instanceof c)||!(x.array.buffer instanceof ArrayBuffer)||
  x.itemSize!==width||x.count!==size||x.normalized!==norm)return;
 return {a:x,bytes:x.array,version:x.version,arity:width,norm};
}
const same=(s:Snap,x:unknown)=>x===s.a&&s.a.array===s.bytes&&s.a.version===s.version&&s.a.itemSize===s.arity&&s.a.normalized===s.norm;
async function prepare(road:RMesh,ground:RMesh,bytes:FourBytes,gate:Gate){
 if(!globalThis.crypto?.subtle)return;
 const rg=road.geometry, gg=ground.geometry, oldMat=road.material, gm=ground.material, oldP=road.parent, gp=ground.parent, token=gate.epoch(),bound=rg.boundingSphere;
 const transform=leaseOriginalRuntimeGround(ground,{receiver:gate.ground});
 if(!transform||!token||!bound||!oldP?.visible||!gp?.visible||!road.visible||!ground.visible||!noGroups(rg)||!noGroups(gg)||
  rg.index!==null||Object.keys(rg.attributes).sort().join(',')!==[...keys].sort().join(',')||
  !deepEqual(road.matrixWorld.elements,PINS.RMatrix)||!transform.current()||
  !gate.eligible()||gate.source()!==PINS.Source)return;
 const r=keys.map(k=>snap(rg.getAttribute(k),k==='roadSurface'?Int8Array:Float32Array,PINS.Road[k].count,PINS.RRows,k==='roadSurface'));
 const g=[snap(gg.getAttribute('position'),Float32Array,3,PINS.GCount,false),snap(gg.getAttribute('uv'),Float32Array,2,PINS.GCount,false),
  snap(gg.index,Uint16Array,1,PINS.ECount,false)];
 if(!r.every((a):a is Snap=>!!a)||!g.every((a):a is Snap=>!!a))return;
 const guardBound=[...bound.center.toArray(),bound.radius];
 let retired=false;
 const live=()=>!retired&&road.geometry===rg&&road.material===oldMat&&road.parent===oldP&&road.visible&&oldP.visible&&
  ground.geometry===gg&&ground.material===gm&&ground.parent===gp&&ground.visible&&gp.visible&&noGroups(rg)&&noGroups(gg)&&rg.index===null&&
  rg.boundingSphere===bound&&deepEqual([...bound.center.toArray(),bound.radius],guardBound)&&
  gate.epoch()===token&&gate.eligible()&&gate.source()===PINS.Source&&deepEqual(road.matrixWorld.elements,PINS.RMatrix)&&
  transform.current()&&Object.keys(rg.attributes).length===4&&
  r.every((s,i)=>same(s,rg.getAttribute(keys[i])))&&same(g[0],gg.getAttribute('position'))&&same(g[1],gg.getAttribute('uv'))&&same(g[2],gg.index);
 const t=keys.map(k=>{
  const signer=PINS.Road[k],data=bytes[k],isSigned=k==='roadSurface',width=isSigned?1:4;
  if(!(data instanceof ArrayBuffer)||data.byteLength!==PINS.extra*signer.count*width)return undefined;
  // Freeze borrowed input into private custody before an asynchronous hash.
  return isSigned?new Int8Array(data.slice(0)):new Float32Array(data.slice(0));
 });
 if(!t.every((a):a is Float32Array<ArrayBuffer>|Int8Array<ArrayBuffer>=>!!a))return;
 // Pin, hash and consume the same independent bytes. Attribute versions do
 // not detect writes through a borrowed ArrayBuffer during a digest await.
 const originals=[...r,...g],frozenOriginals=originals.map(x=>freezeBytes(x.bytes));
 const frozenTail=t.map(x=>new Uint8Array(x.buffer,x.byteOffset,x.byteLength));
 const p=await Promise.all([...frozenOriginals,...frozenTail].map(digest));
 if(!live()||!keys.every((k,i)=>p[i]===PINS.Road[k].stock&&p[i+7]===PINS.Road[k].suf)||
  ![PINS.GroundHashes.position,PINS.GroundHashes.uv,PINS.GroundHashes.index].every((x,i)=>x===p[i+4])||
  !originals.every((s,i)=>identicalBytes(frozenOriginals[i],s.bytes)))return;
 const pt=new Vector3(), b=bound.clone(), newP=t[0];
 for(let i=0;i<newP.length;i+=3){
  pt.set(newP[i],newP[i+1],newP[i+2]);
  if(![pt.x,pt.y,pt.z].every(Number.isFinite)||!b.containsPoint(pt)||rg.boundingBox&&!rg.boundingBox.containsPoint(pt))return;
 }
 const merged=new BufferGeometry(); merged.boundingSphere=b; merged.boundingBox=rg.boundingBox?.clone()??null;
 for(let i=0;i<4;i++){
  const name=keys[i], old=frozenOriginals[i], suffix=frozenTail[i], width=PINS.Road[name].count;
  const bytes=old.length+suffix.length,style=name==='roadSurface';
  const words=style?new Int8Array(bytes):new Float32Array(bytes/Float32Array.BYTES_PER_ELEMENT);
  const out=toBytes(words);
  out.set(old);out.set(suffix,old.length);
  merged.setAttribute(name,new BufferAttribute(words,width,style));
 }
 function retire(){if(!retired){retired=true;merged.dispose();}}
 if(!live()){retire();return;}
 return {candidate:merged,sourceGeometry:rg,live,retire};
}
export type OlearyServiceOffer = NonNullable<Awaited<ReturnType<typeof prepare>>>;
export async function borrowDetachedServiceGeometry(road:RMesh,ground:RMesh,bytes:FourBytes,gate:Gate){
 try{return await prepare(road,ground,bytes,gate);}catch{return undefined;}
}
