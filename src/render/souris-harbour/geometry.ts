import {Box3, BufferAttribute, BufferGeometry, DoubleSide, ShaderMaterial, StaticDrawUsage, Vector3} from 'three';
import type {Mesh, Scene} from 'three';
import {BLOCK} from './pins.ts';
import {wallFinish} from './shader.ts';
import {ownRoadsideShape} from '../souris-harbour-roadside/roadside-suffix-geometry.ts';
import type {RoadsideShape} from '../souris-harbour-roadside/shape-authority.ts';

const OLD=13953, ART=8322;
const keys=['position','normal','color','uv','topFlag','facadeStyle'] as const;
const all=[...keys,'homeFinish'] as const;
const bytes=(a:BufferAttribute['array'])=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const digest=async (a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),
 x=>x.toString(16).padStart(2,'0')).join('');
const matches=(a:ArrayLike<number>,b:ArrayLike<number>)=>{if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;};
const ordinary=(g:BufferGeometry)=>!g.index&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
 !g.morphTargetsRelative&&!Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).length===keys.length;
const cut=new Set<number>(BLOCK.walls.cut);
const packedIndices=()=>{
 if(cut.size!==210)return;
 const out=new Uint16Array(OLD-cut.size+ART);
 let j=0;
 for(let i=0;i<OLD;i++)if(!cut.has(i))out[j++]=i;
 for(let i=OLD;i<OLD+ART;i++)out[j++]=i;
 return j===out.length?out:undefined;
};

export type HarbourOwner=Readonly<{mesh:Mesh,scene:Scene,current:()=>boolean}>;
/** Preserve all untouched stock draws on this owner in stock index order, then
 * append the relief. No scene attachment, shader replacement or original
 * buffer edits occur during optional preparation. */
export async function prepareHarbour(o:HarbourOwner,packet:Uint8Array<ArrayBuffer>){
 const {mesh,scene,current}=o,g=mesh.geometry,m=mesh.material;
 if(!(m instanceof ShaderMaterial)||!g.boundingSphere||!globalThis.crypto?.subtle||packet.byteLength!==540930)return;
 const {vertexShader:v,fragmentShader:f,uniforms,defines,version,onBeforeCompile,customProgramCacheKey}=m;
 // Archive and browser both target the same exact WebGL Float32 translation.
 // Keep any harmless host Float64 representational difference pinned after intake.
 const mount=mesh.position.toArray(),matrix=[1,0,0,0,0,1,0,0,0,0,1,0,...BLOCK.walls.ownerTransform,1].map(Math.fround);
 const transform=()=>mesh.matrixAutoUpdate&&matches(mount.map(Math.fround),BLOCK.walls.ownerTransform.map(Math.fround))&&
  matches(mesh.position.toArray(),mount)&&matches(mesh.matrixWorld.elements.map(Math.fround),matrix)&&
  matches(mesh.quaternion.toArray(),[0,0,0,1])&&matches(mesh.scale.toArray(),[1,1,1])&&
  mesh.layers.mask===1&&mesh.renderOrder===0;
 const abi=[m.opacity,m.depthFunc,m.colorWrite,m.alphaTest,m.alphaToCoverage,m.alphaHash,m.wireframe,m.polygonOffset,m.blending,m.premultipliedAlpha];
 const stock=(mounted=g)=>current()&&mesh.parent===scene&&mesh.visible&&mesh.geometry===mounted&&mesh.material===m&&
  !scene.overrideMaterial&&transform()&&ordinary(g)&&!!g.boundingSphere&&
  m.vertexShader===v&&m.fragmentShader===f&&m.uniforms===uniforms&&m.defines===defines&&m.version===version&&
  m.onBeforeCompile===onBeforeCompile&&m.customProgramCacheKey===customProgramCacheKey&&
  m.side===DoubleSide&&!m.transparent&&m.depthTest&&m.depthWrite&&m.vertexColors&&m.visible&&
  m.opacity===1&&m.colorWrite&&!m.alphaToCoverage&&!m.alphaHash&&!m.wireframe&&!m.polygonOffset&&
  matches([m.opacity,m.depthFunc,+m.colorWrite,m.alphaTest,+m.alphaToCoverage,+m.alphaHash,+m.wireframe,+m.polygonOffset,m.blending,+m.premultipliedAlpha],
   abi.map(Number));
 if(!stock())return;
 const indices=packedIndices();
 const banks=keys.map(name=>{
  const a=g.getAttribute(name),p=BLOCK.walls.banks[name];
  if(!(a instanceof BufferAttribute)||a.count!==OLD||a.itemSize!==p.itemSize||a.normalized||
   a.usage!==StaticDrawUsage||(name==='facadeStyle'?!(a.array instanceof Uint8Array):!(a.array instanceof Float32Array)))return;
  return {a,name,words:a.array,revision:a.version,data:bytes(a.array).slice()};
 });
 if(!indices||banks.some(b=>!b))return;
 const state=(mounted=g)=>stock(mounted)&&banks.every(b=>!!b&&g.getAttribute(b.name)===b.a&&b.words===b.a.array&&b.revision===b.a.version&&b.a.count===OLD&&
  b.a.itemSize===BLOCK.walls.banks[b.name].itemSize&&b.a.usage===StaticDrawUsage&&!b.a.normalized);
 const exact=()=>state()&&banks.every(b=>!!b&&matches(b.data,bytes(b.words)));
 const enc=new TextEncoder();
 const known=await Promise.all([digest(enc.encode(v)),digest(enc.encode(f)),digest(packet),...banks.map(b=>digest(b!.data))]);
 if(known[0]!==BLOCK.native.shader[0]||known[1]!==BLOCK.native.shader[1]||known[2]!==BLOCK.walls.bankSHA||
  !keys.every((k,i)=>known[i+3]===BLOCK.native[k])||!exact())return;
 const geometry=new BufferGeometry();
 let material:ShaderMaterial|undefined,complete=false;
 try{
  for(const name of all){
   const p=BLOCK.walls.banks[name],data=packet.slice(p.byteOffset,p.byteOffset+p.bytes);
   if(data.length!==p.bytes||await digest(data)!==p.sha)return;
   const a=name==='facadeStyle'?data:new Float32Array(data.buffer);
   if(a.length!==ART*p.itemSize)return;
   for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i]))return;
   if(name==='facadeStyle'||name==='topFlag'){for(let i=0;i<a.length;i++)if(a[i]!==0)return;}
   if(name==='homeFinish'){for(let i=2;i<a.length;i+=4)if(a[i]<2)return;}
   const out=name==='facadeStyle'?new Uint8Array((OLD+ART)*p.itemSize):new Float32Array((OLD+ART)*p.itemSize);
   const original=banks.find(b=>b?.name===name);
   if(original)bytes(out).set(original.data);
   out.set(a,OLD*p.itemSize);
   geometry.setAttribute(name,new BufferAttribute(out,p.itemSize));
  }
  if(!exact())return;
  const p=geometry.getAttribute('position'),old=g.getAttribute('position');
  if(!(old instanceof BufferAttribute))return;
  const box=new Box3().setFromBufferAttribute(old);
  const s=g.boundingSphere!,point=new Vector3();
  for(let i=OLD;i<OLD+ART;i++){
   point.fromBufferAttribute(p,i);
   if(!s.containsPoint(point)||!box.containsPoint(point))return;
  }
  geometry.setIndex(new BufferAttribute(indices,1));
  geometry.boundingSphere=s.clone();geometry.boundingBox=g.boundingBox?.clone()??box;
  material=wallFinish(m);if(!material||!state())return;
  complete=true;
  let sealed=false;
  return {geometry,material,old:g,donor:m,exact,current:()=>!sealed&&state()&&s===g.boundingSphere,
   submitting:()=>!sealed&&state(geometry)&&s===g.boundingSphere,
   bindAuthoredAlternate:(source:BufferGeometry,selected:BufferGeometry,exact:()=>boolean)=>{
    // Instance-owned proof for one already authenticated inboard V5 bank only.
    // The untouched shipping submission below remains geometry-exact.
    if(sealed||source!==geometry||selected===source||!state()||!exact())return;
    const p=selected.getAttribute('position'),e=selected.index;
    if(!(p instanceof BufferAttribute)||p.count!==23877||!(e?.array instanceof Uint16Array)||e.count!==23667||
       !selected.boundingBox?.equals(geometry.boundingBox!)||!selected.boundingSphere?.equals(geometry.boundingSphere!)||
       selected.groups.length||selected.drawRange.start!==0||selected.drawRange.count!==Infinity)return;
    const attrs=Object.keys(selected.attributes).sort(),keys=Object.keys(geometry.attributes).sort();
    if(attrs.join(',')!==keys.join(',')||selected.getIndirect()!==null||selected.morphTargetsRelative||
      Object.keys(selected.morphAttributes).length)return;
    const stamps=attrs.map(k=>{
     const a=selected.getAttribute(k);
     return a instanceof BufferAttribute?{k,a,gen:a.version,words:a.array}:undefined;
    });
    if(stamps.some(v=>!v))return;
    const oldBox=selected.boundingBox!,oldSphere=selected.boundingSphere!,ref=oldBox.clone(),radius=oldSphere.clone();
    const b=e.array,version=e.version;
    return ()=>!sealed&&s===g.boundingSphere&&exact()&&state(selected)&&selected.index===e&&e.array===b&&e.version===version&&
     selected.boundingBox===oldBox&&oldBox.equals(ref)&&selected.boundingSphere===oldSphere&&oldSphere.equals(radius)&&
     !selected.groups.length&&selected.drawRange.start===0&&selected.drawRange.count===Infinity&&selected.getIndirect()===null&&
     !selected.morphTargetsRelative&&!Object.keys(selected.morphAttributes).length&&Object.keys(selected.attributes).length===attrs.length&&
     stamps.every(v=>!!v&&selected.getAttribute(v.k)===v.a&&v.a.version===v.gen&&v.a.array===v.words);
   },
   bindRoadsideAlternate:(proof:RoadsideShape)=>{
    // Separate from the published V5 binder. An approved range is
    // structurally valid even if the optional shader later loses linkage.
    if(!ownRoadsideShape(proof)||proof.foundation!==geometry||proof.geometry===geometry||sealed||
       !exact()||!proof.current()||!proof.geometry.boundingBox?.equals(geometry.boundingBox!)||
       !proof.geometry.boundingSphere?.equals(geometry.boundingSphere!))return;
    return (range=Infinity)=>!sealed&&ownRoadsideShape(proof)&&s===g.boundingSphere&&
     state(proof.geometry)&&proof.supportedRange(range);
   },
   dispose:()=>{if(!sealed){sealed=true;geometry.dispose();material!.dispose();}}};
 }finally{if(!complete){geometry.dispose();material?.dispose();}}
}
