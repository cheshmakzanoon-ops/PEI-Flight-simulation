import {BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial,REVISION,ShaderMaterial,StaticDrawUsage,Texture,Vector3,type Scene,type PerspectiveCamera,type WebGLRenderer} from 'three';
import {SOURCE_264} from '../summerside-building/signed-stock-facade.ts';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';
import {authorBlock} from './material.ts';
import walls from './fields.json' with {type:'json'};
import {BLOCK} from './authority.ts';
import {decodeSignedTail,loadSignedTail,sha} from './tail-reader.ts';
export {sha} from './tail-reader.ts';
import type {Variant148} from './intake148.ts';
import type {Tail} from './tail-reader.ts';

export type NativeMesh=Mesh<BufferGeometry,ShaderMaterial>;
export type Source={wire:ArrayBuffer;mesh:NativeMesh;current:()=>boolean;
 pairedCohortRoots:()=>{wharf?:import('three').Object3D;station?:import('three').Object3D}};
export type Mounted=Readonly<{mesh:NativeMesh;remainder:BufferGeometry;incumbent:NativeMesh;shape:Readonly<{id:string;out:number;outSha:string}>}>;
type A=Float32Array<ArrayBuffer>|Int16Array<ArrayBuffer>|Uint8Array<ArrayBuffer>|Uint32Array<ArrayBuffer>;
export const bytes=(a:BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
export const equal=(v:ArrayLike<unknown>,w:ArrayLike<unknown>)=>v.length===w.length&&Array.from(v).every((x,i)=>x===w[i]);
export const types={Float32Array,Int16Array,Uint8Array,Uint32Array};
const names=Object.keys(BLOCK.S).filter(k=>k!=='E') as (Exclude<keyof typeof BLOCK.S,'E'>)[];
const exact=(a:BufferAttribute,key:keyof typeof BLOCK.A,d:Readonly<{type:keyof typeof types;size:number;nBytes:number}>,count:number)=>a instanceof BufferAttribute&&
 !a.normalized&&a.usage===StaticDrawUsage&&a.itemSize===d.size&&a.count===count&&
 a.array instanceof types[d.type]&&a.array.byteLength===d.nBytes&&key in BLOCK.A;
export const decodeTail=(p:Uint8Array<ArrayBuffer>)=>decodeSignedTail(p,BLOCK.tail,'S4VF0001');
export const readBlockAsset=(signal:AbortSignal,origin=location.origin,request=fetch)=>
 loadSignedTail(new URL('./authored-4shells.sp4pack',import.meta.url),BLOCK.tail,'S4VF0001',signal,origin,request);
export const candidateIndex=(extraRows=0)=>{
 if(extraRows!==0&&extraRows!==270)throw Error('unexpected signed extension row count');
 const idx=new Uint32Array(BLOCK.candidateE.count+extraRows),omit=new Set(SOURCE_264.starts.flatMap(j=>[j,j+1,j+2]));
 let o=0;
 for(let j=0;j<69906;j++){
  if(omit.has(j)||BLOCK.oldProtected.some(([a,b])=>j>=a&&j<b))continue;
  if(o>=BLOCK.S.E.rows)throw Error('wrong exact old index scope');
  idx[o++]=j;
 }
 if(o!==BLOCK.S.E.rows)throw Error('wrong signed retained index prefix arithmetic');
 for(let k=0;k<BLOCK.tail.rows+extraRows;k++)idx[o++]=69906+k;
 if(o!==idx.length)throw Error('wrong bounded candidate index');
 return idx;
};
type Program={program:WebGLProgram;isReady:()=>boolean};
export const program=(r:WebGLRenderer,m:ShaderMaterial)=>(r.properties.get(m) as {currentProgram?:Program}).currentProgram;
const validGeom=(g:BufferGeometry)=>g.drawRange.start===0&&g.drawRange.count===Infinity&&
 !g.groups.length&&!g.getIndirect()&&!Object.keys(g.morphAttributes).length;
type AbortedSetup={renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:Source;signal:AbortSignal;allowed:()=>boolean};
type ReadBase=(signal:AbortSignal)=>Promise<Tail|undefined>;
type ReadExtension=(signal:AbortSignal)=>Promise<Variant148|undefined>;
export const prepareBlock=(args:AbortedSetup,read:ReadBase=readBlockAsset)=>prepareBank(args,read);
export const prepareExtendedBlock=(args:AbortedSetup,read:ReadBase,extension:ReadExtension)=>prepareBank(args,read,extension);

async function prepareBank({renderer:r,scene,camera,source:s,signal,allowed}:AbortedSetup,read:ReadBase,readExtension?:ReadExtension){
 const gl=r.getContext(),direct=r.renderBufferDirect,m=s.mesh,stock=m.material,base=m.geometry,oldRef=Object.entries(base.attributes),oldBounds=base.boundingSphere;
 if(REVISION!=='187'||!(gl instanceof WebGL2RenderingContext)||!(stock instanceof ShaderMaterial)||!validGeom(base)||!oldBounds||
  !oldBounds.center.toArray().every(Number.isFinite)||!(oldBounds.radius>0)||!s.current()||
  !equal(oldRef.map(([k])=>k).sort(),[...names].sort())||s.wire.byteLength!==20163||!allowed())return;
 const U=stock.uniforms,sky=U.townWallSky,env=U.waterStreetSky,gain=U.townWallGain,ver=stock.version;
 const v=stock.vertexShader,f=stock.fragmentShader,created=program(r,stock),sameSky=sky?.value,sea=env?.value;
 if(!created||!(sameSky instanceof Texture)||!(sea instanceof Texture)||sameSky===sea||sea!==scene.environment||sameSky.source!==sea.source)return;
 const sourceVersion=sameSky.source.version;
 const snap=names.flatMap(name=>{
  const a=base.getAttribute(name),p=BLOCK.S[name];
  if(!(a instanceof BufferAttribute)||a.array.constructor.name!==p.type||a.itemSize!==p.size||
     a.array.byteLength!==69906*p.size*a.array.BYTES_PER_ELEMENT||a.count!==p.rows||a.normalized||a.usage!==StaticDrawUsage)return [];
  return [{a,name,p,version:a.version,data:a.array}];
 });
 if(snap.length!==7)return;
 const exactShared=(g:BufferGeometry)=>validGeom(g)&&Object.keys(g.attributes).length===7&&
   snap.every(q=>g.getAttribute(q.name)===q.a&&q.a.version===q.version&&q.a.array===q.data);
 const bounds=[...oldBounds.center.toArray(),oldBounds.radius];
 const current=()=>!signal.aborted&&allowed()&&s.current()&&m.parent===scene&&m.visible&&m.material===stock&&
   m.onBeforeRender===Mesh.prototype.onBeforeRender&&m.onAfterRender===Mesh.prototype.onAfterRender&&
   equal([...(m.geometry.boundingSphere?.center.toArray()??[]),m.geometry.boundingSphere?.radius],bounds)&&
  validGeom(m.geometry)&&exactShared(m.geometry)&&stock.vertexShader===v&&stock.fragmentShader===f&&stock.version===ver&&
  stock.uniforms===U&&U.townWallSky===sky&&U.waterStreetSky===env&&U.townWallGain===gain&&gain.value===1&&
  sky.value===sameSky&&env.value===sea&&sea===scene.environment&&sameSky.source===sea.source&&sameSky.source.version===sourceVersion&&
  program(r,stock)===created&&gl.isProgram(created.program)&&!gl.isContextLost()&&r.getContext()===gl&&
  equal(m.matrixWorld.elements.map(Math.fround),BLOCK.M);
 if(!current())return;
 const enc=new TextEncoder();
 const [wire,vs,fs,...hash]=await Promise.all([sha(new Uint8Array(s.wire).slice()),sha(enc.encode(v)),sha(enc.encode(f)),
  ...snap.map(x=>sha(bytes(x.a).slice()))]);
 if(wire!==BLOCK.chunk||vs!==BLOCK.shader[0]||fs!==BLOCK.shader[1]||!snap.every((a,i)=>a.p.sha===hash[i])||!current())return;
 const [tail,extra]=await Promise.all([read(signal),readExtension?.(signal)]);
 if(!tail||(readExtension&&!extra)||!current())return;
 const sh=authorBlock(v,f,walls as Parameters<typeof authorBlock>[2],69906,extra?.pin.faces);
 if(!sh)return;
 const extraRows=extra?.pin.tail.rows??0;
 const full=candidateIndex(extraRows),index=new BufferAttribute(full,1,false);
 if(await sha(bytes(index).slice(0,BLOCK.candidateE.count*4))!==BLOCK.candidateE.sha||
    (extra&&(full.length!==extra.pin.candidateE.count||await sha(bytes(index).slice())!==extra.pin.candidateE.sha))||!current())return;
 const g=new BufferGeometry();
 g.setIndex(index);
 const aRows=69906+BLOCK.tail.rows+extraRows;
 for(const q of snap){
  const existing=q.a.array as A,target=new types[q.p.type](aRows*q.p.size) as A;
  target.set(existing);
  const bank=tail[q.name],ext=extra?.tail[q.name];
  if(bank)target.set(bank.array as A,existing.length);
  if(ext)target.set(ext.array as A,(69906+BLOCK.tail.rows)*q.p.size);
  g.setAttribute(q.name,new BufferAttribute(target,q.p.size,false));
 }
 const role=new Float32Array(aRows*4);
 if(!tail.sbLook||(extra&&!extra.tail.sbLook)){g.dispose();return;}
 role.set(tail.sbLook.array as Float32Array,69906*4);
 if(extra?.tail.sbLook)role.set(extra.tail.sbLook.array as Float32Array,(69906+BLOCK.tail.rows)*4);
 g.setAttribute('sbLook',new BufferAttribute(role,4,false));
 const att=Object.entries(extra?.pin.banks??BLOCK.A);
 if(att.length!==Object.keys(BLOCK.A).length){g.dispose();return;}
 if(!(await Promise.all(att.map(async([k,d])=>{
  const a=g.getAttribute(k) as BufferAttribute;
  return exact(a,k as keyof typeof BLOCK.A,d,aRows)&&await sha(bytes(a).slice())===d.sha;
 }))).every(Boolean)||!current()){g.dispose();return;}
 const pos=g.getAttribute('position'),t=new Vector3();
 for(let j=69906;j<aRows;j++)if(oldBounds.distanceToPoint(t.fromBufferAttribute(pos,j))>0){
  g.dispose();return;
 }
 g.boundingSphere=oldBounds.clone();g.boundingBox=base.boundingBox?.clone()??null;
 const art=forkLiveShaderUniforms(stock);
 art.uniforms=U;art.vertexShader=sh.v;art.fragmentShader=sh.f;
 const cache=stock.customProgramCacheKey();
 art.customProgramCacheKey=()=>cache+(extra?'|summerside-signed-block-art-v4':'|summerside-four-block-art-v3');
 art.name=extra?'Summerside waterfront masonry and joinery':'Summerside four-building masonry and joinery';
 art.needsUpdate=true;
 const carrierMaterial=new MeshBasicMaterial({visible:false}),carrier=new Mesh(g,carrierMaterial);
 carrier.visible=false;carrier.frustumCulled=false;carrier.layers.mask=m.layers.mask;
 let ready=false,disposed=false,retiring=false,busy=false;
 const release=()=>{if(!disposed){disposed=true;scene.remove(carrier);g.dispose();art.dispose();carrierMaterial.dispose();}};
 const dispose=()=>{retiring=true;if(!busy)release();};
 try{
  const draft=new Mesh(g,art),all=r.compile(draft,camera,scene);
  const work=program(r,art);
  if(all.size!==1||!all.has(art)||!work||!gl.isProgram(work.program))return;
  for(let i=0;!work.isReady();i++){
   if(i>=(extra?54:300)||!current()||program(r,art)!==work)return;
   await new Promise(resolve=>setTimeout(resolve,16));
  }
  if(program(r,art)!==work||!gl.getProgramParameter(work.program,gl.LINK_STATUS)||gl.getAttribLocation(work.program,'sbLook')<0||
     !current())return;
  const authFields=Object.entries(g.attributes).flatMap(([k,a])=>a instanceof BufferAttribute?[[k,a,a.array,a.version] as const]:[]);
  if(authFields.length!==Object.keys(BLOCK.A).length)return;
  scene.add(carrier);ready=true;
  const initialE=index.array,eVersion=index.version;
  const readyNow=()=>!disposed&&!retiring&&carrier.parent===scene&&!carrier.visible&&!carrierMaterial.visible&&current()&&
   g.index===index&&index.array===initialE&&index.version===eVersion&&validGeom(g)&&
   Object.keys(g.attributes).length===authFields.length&&authFields.every(([k,a,arr,v])=>g.getAttribute(k)===a&&a.array===arr&&a.version===v)&&
   program(r,art)===work&&art.uniforms===U;
  const borrowForOnePaint=()=>{
   if(busy||!readyNow())return;
   busy=true;
   return ()=>{busy=false;if(retiring)release();};
  };
  const eMemo=new WeakMap<BufferGeometry,{a:BufferAttribute;storage:BufferAttribute['array'];version:number}>();
  const inMount=(mount:Mounted)=>{
   const a=mount.remainder.index;
   const roots=s.pairedCohortRoots();
   if(retiring||disposed||mount.shape.id!=='wharf-and-station-ordinary'||mount.shape.out!==BLOCK.S.E.rows||mount.shape.outSha!==BLOCK.S.E.sha||
      !roots.wharf||!roots.station||roots.wharf===roots.station||roots.wharf.parent!==scene||roots.station.parent!==scene||
      !roots.wharf.visible||!roots.station.visible||mount.mesh!==m||m.geometry!==mount.remainder||
      m.material!==stock||!mount.incumbent.visible||mount.incumbent.parent!==scene||mount.incumbent.material.uniforms!==U||
      mount.incumbent.geometry.getAttribute('position').count!==BLOCK.publishedCapCount||
      !a||a.count!==BLOCK.S.E.rows||a.itemSize!==1||a.normalized||!(a.array instanceof Uint32Array)||!exactShared(mount.remainder))return false;
   const checked=eMemo.get(mount.remainder);
   if(checked)return a===checked.a&&a.array===checked.storage&&a.version===checked.version;
   for(let j=0;j<a.count;j++)if(a.array[j]!==full[j])return false;
   eMemo.set(mount.remainder,{a,storage:a.array,version:a.version});
   return true;
  };
  return {g,art,stock,base,carrier,readyNow,inMount,current,borrowForOnePaint,dispose,source:s,direct};
 }finally{if(!ready)dispose();}
}
export type Candidate=NonNullable<Awaited<ReturnType<typeof prepareBlock>>>;
