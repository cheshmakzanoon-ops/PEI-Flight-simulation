import {BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial,ShaderMaterial,Vector3,REVISION,Object3D}from 'three';
import type {PerspectiveCamera,Scene,WebGLRenderer}from 'three';
import {forkLiveShaderUniforms}from '../live-shader-uniforms.ts';
import {composeQueensWalls,QUEENS_WALL_GAIN}from './compose.ts';
import {PINS as DEFAULT}from './pins.generated.ts';

const safe=(fn:()=>boolean)=>{try{return fn();}catch{return false;}};
const copy=(a:BufferAttribute)=>Uint8Array.from(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));
export const queensBankSha=async(bytes:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
 v=>v.toString(16).padStart(2,'0')).join('');
const nativeMaterialId=(m:ShaderMaterial)=>Number((m as ShaderMaterial&{id?:number}).id);
const delay=()=>new Promise<void>(resolve=>setTimeout(resolve,16));
const now=()=>performance.now();
const bounded=async(stream:ReadableStream<Uint8Array>,n:number,signal:AbortSignal)=>{
 const out=new Uint8Array(n),rd=stream.getReader();let i=0;
 try{
  for(;;){
   const x=await rd.read();if(x.done)break;
   if(signal.aborted||i+x.value.length>n){await rd.cancel();return;}
   out.set(x.value,i);i+=x.value.length;
  }
 }finally{rd.releaseLock();}
 if(i===n&&!signal.aborted)return out;
};
export type WallBank=Readonly<{name:string;type:'Uint8Array'|'Float32Array';size:number;offset:number;bytes:number;sha:string}>;
type Meta=Readonly<{transferBytes:number;transferSHA:string;rawBytes:number;rawSHA:string}>;
export type WallRecipe=Meta&Readonly<{old:number;art:number;retained:number;model:readonly number[];
 keptIndexSHA:string;attrs:readonly WallBank[];oldBanks:Readonly<Record<string,string>>;removed:readonly number[]}>;
export async function verifiedWallGzip(compressed:Uint8Array<ArrayBuffer>,q:Meta,signal:AbortSignal){
 if(signal.aborted||compressed.length!==q.transferBytes||typeof DecompressionStream==='undefined'||
    !globalThis.crypto?.subtle||await queensBankSha(compressed)!==q.transferSHA)return;
 const raw=await bounded(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')),q.rawBytes,signal);
 if(!raw||signal.aborted||await queensBankSha(raw)!==q.rawSHA)return;
 return raw;
}
export async function buildWallGeometry(raw:Uint8Array<ArrayBuffer>,q:WallRecipe,signal:AbortSignal){
 if(raw.length!==q.rawBytes||signal.aborted||await queensBankSha(raw)!==q.rawSHA)return;
 const g=new BufferGeometry();let done=false;
 try{
  for(const rec of q.attrs){
   const b=raw.slice(rec.offset,rec.offset+rec.bytes);
   if(b.length!==rec.bytes||signal.aborted||await queensBankSha(b)!==rec.sha)return;
   const a=rec.type==='Uint8Array'?b:new Float32Array(b.buffer);
   if(a.length!==q.art*rec.size||!a.every(Number.isFinite))return;
   g.setAttribute(rec.name,new BufferAttribute(a,rec.size,false));
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  done=true;return g;
 }finally{if(!done)g.dispose();}
}
export async function decodedQueensWalls(compressed:Uint8Array<ArrayBuffer>,signal:AbortSignal){
 const raw=await verifiedWallGzip(compressed,DEFAULT,signal);
 return raw?buildWallGeometry(raw,DEFAULT,signal):undefined;
}
export async function loadWallArchive(uri:URL,count:number,signal:AbortSignal){
 if(signal.aborted||uri.origin!==location.origin)return;
 const res=await fetch(uri,{signal,redirect:'error',credentials:'same-origin'});
 if(res.status!==200||res.url!==uri.href||res.headers.has('Content-Encoding')||res.headers.has('Content-Range')||
  res.headers.get('Content-Length')!==String(count)||!res.body)return;
 return bounded(res.body,count,signal);
}
export async function loadQueensWalls(signal:AbortSignal){
 return loadWallArchive(new URL('./QUEENS-HARBOUR-FACE.rgpack',import.meta.url),DEFAULT.transferBytes,signal);
}
type Owner={mesh:Mesh<BufferGeometry,ShaderMaterial>;current:()=>boolean;wire:ArrayBuffer};
export type OriginalSortedForward=(g:BufferGeometry)=>void;
export type QueensWallConfig={renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:Owner;signal:AbortSignal;permit:()=>boolean;};
type Variant=Readonly<{pins:WallRecipe;build:(signal:AbortSignal)=>Promise<BufferGeometry|undefined>}>;
export async function prepareQueensWallActor(o:QueensWallConfig,variant?:Variant){
 const Q=variant?.pins??DEFAULT;
 const {scene,camera,signal,renderer:r,source}=o,m=source.mesh,original=m.geometry,stock=m.material;
 const exactMatrix=()=>Q.model.every((x,i)=>Object.is(x,Math.fround(m.matrixWorld.elements[i])));
 if(REVISION!=='187'||!globalThis.crypto?.subtle||signal.aborted||!safe(o.permit)||!(stock instanceof ShaderMaterial)||
  original.index||original.drawRange.start!==0||original.drawRange.count!==Infinity||original.groups.length||
  original.getAttribute('position')?.count!==Q.old||!original.boundingSphere||!exactMatrix()||
  m.onBeforeRender!==Object3D.prototype.onBeforeRender||m.onAfterRender!==Object3D.prototype.onAfterRender)return;
 const v=stock.vertexShader,f=stock.fragmentShader,refs=stock.uniforms,stockRev=stock.version;
 const fields=Object.keys(original.attributes).sort(),snap=fields.map(name=>{
  const a=original.getAttribute(name);
  return a instanceof BufferAttribute?{name,ref:a,version:a.version,words:a.array}:undefined;
 });
 if(snap.some(x=>!x))return;
 const base=()=>safe(source.current)&&m.parent===scene&&m.material===stock&&m.visible&&exactMatrix()&&
  !scene.overrideMaterial&&stock.vertexShader===v&&stock.fragmentShader===f&&stock.version===stockRev&&stock.uniforms===refs&&
  m.onBeforeRender===Object3D.prototype.onBeforeRender&&m.onAfterRender===Object3D.prototype.onAfterRender&&
  snap.every(x=>!!x&&original.getAttribute(x.name)===x.ref&&x.ref.array===x.words&&x.ref.version===x.version);
 const before=()=>!signal.aborted&&m.geometry===original&&base()&&safe(o.permit);
 if(!before())return;
 const exact=await Promise.all(Object.entries(Q.oldBanks).map(async([k,d])=>{
  const q=original.getAttribute(k);return q instanceof BufferAttribute&&!q.normalized&&await queensBankSha(copy(q))===d;
 }));
 if(!exact.every(Boolean)||source.wire.byteLength!==11843||
  await queensBankSha(new Uint8Array(source.wire))!=='a22a8bc48f0a8d857303fd9f87cf858213cca4050e1ca38cc1db8554f3a87b7a'||!before())return;
 let g:BufferGeometry|undefined;
 if(variant)g=await variant.build(signal);
 else {
  const artBytes=await loadQueensWalls(signal);if(!artBytes||!before())return;
  g=await decodedQueensWalls(artBytes,signal);
 }
 if(!g)return;
 if(!before()){g.dispose();return;}
 const authorised=g;
 let art:Mesh<BufferGeometry,ShaderMaterial>|undefined,keep:BufferGeometry|undefined,mat:ShaderMaterial|undefined,pass=false,dead=false;
 let carrier:Mesh<BufferGeometry,MeshBasicMaterial>|undefined;
 const helper=new MeshBasicMaterial({visible:false});
 const free=()=>{
  if(art?.parent===scene)scene.remove(art);
  if(carrier?.parent===scene)scene.remove(carrier);
  if(keep){for(const key of fields)keep.deleteAttribute(key);keep.dispose();}
  helper.dispose();authorised.dispose();mat?.dispose();
 };
 try{
  const p=authorised.getAttribute('position'),sphere=original.boundingSphere,x=new Vector3();
  if(!sphere||!(p instanceof BufferAttribute)||!before())return;
  for(let i=0;i<p.count;i++)if(x.fromBufferAttribute(p,i).distanceTo(sphere.center)>sphere.radius+1e-4)return;
  const omit=new Set<number>(Q.removed.flatMap(x=>[x,x+1,x+2]));
  const E=new Uint32Array(Q.retained);
  for(let i=0,j=0;i<Q.old;i++)if(!omit.has(i))E[j++]=i;
  if(await queensBankSha(new Uint8Array(E.buffer))!==Q.keptIndexSHA||!before())return;
  keep=new BufferGeometry();
  for(const a of snap)if(a)keep.setAttribute(a.name,a.ref);
  keep.setIndex(new BufferAttribute(E,1));
  keep.boundingSphere=sphere.clone();keep.boundingBox=original.boundingBox?.clone()??null;
  authorised.boundingSphere=sphere.clone();authorised.boundingBox=original.boundingBox?.clone()??authorised.boundingBox;
  const shader=composeQueensWalls(v,f);if(!shader)return;
  const gain={value:0};
  mat=forkLiveShaderUniforms(stock,{[QUEENS_WALL_GAIN]:gain});
  mat.vertexShader=shader.vertex;mat.fragmentShader=shader.fragment;mat.name='Recessed Queens harbour wall';
  const info=mat;
  const mesh=art=new Mesh(authorised,info);
  // The sibling is r187-sorted after the opaque stock receiver, but zero
  // count is the fallback for any frame that fails the exact roof loan.
  let early=false,forwarded=false;
  authorised.setDrawRange(0,0);
  mesh.onBeforeRender=()=>{if(!forwarded)early=true;};
  mesh.renderOrder=m.renderOrder;
  mesh.position.copy(m.position);mesh.quaternion.copy(m.quaternion);mesh.scale.copy(m.scale);
  mesh.frustumCulled=m.frustumCulled;mesh.layers.mask=m.layers.mask;mesh.visible=false;
  // Three needs to register the remainder geometry for normal E disposal.
  // This uses the original traversal and an invisible material: no sorted draw.
  const register=carrier=new Mesh(keep,helper);register.position.copy(m.position);
  register.frustumCulled=false;register.layers.mask=m.layers.mask;register.visible=false;
  scene.add(mesh,register);
  const gl=r.getContext(),compiled=r.compile(mesh,camera,scene);
  if(compiled.size!==1||!compiled.has(info))return;
  const here=()=> (r.properties.get(info) as {currentProgram?:{program:WebGLProgram;isReady:()=>boolean}}).currentProgram;
  const record=here(),program=record?.program,end=now()+5000;
  if(!record||!program)return;
  while(now()<end&&!record.isReady()){
   if(!before()||gl.isContextLost()||here()!==record)return;
   await delay();
  }
  if(!before()||!record.isReady()||!gl.isProgram(program)||gl.getProgramParameter(program,gl.LINK_STATUS)!==true||
   ['position','normal','color','edgeMaterial','wallSubject'].some(k=>gl.getAttribLocation(program,k)<0)||
   gl.getUniformLocation(program,QUEENS_WALL_GAIN)===null)return;
  const env=scene.environment;
  let borrowed=false;
  const stableOwner=()=>!dead&&m.geometry===original&&base()&&mesh.parent===scene&&
   register.parent===scene&&!helper.visible&&register.geometry===keep&&mesh.geometry===authorised&&mesh.material===info&&
   r.sortObjects&&mesh.renderOrder===m.renderOrder&&mesh.layers.mask===m.layers.mask&&
   !info.transparent&&!stock.transparent&&nativeMaterialId(stock)<nativeMaterialId(info)&&
   here()===record&&r.getContext()===gl&&!gl.isContextLost()&&scene.environment===env;
  const live=()=>stableOwner()&&!borrowed&&!mesh.visible&&!register.visible;
  const rest=keep;
  pass=true;
  return {live,source:source.mesh,carrier:mesh,packed:Q.transferSHA,
   // The established roof owner alone calls this, after it has validated its
   // original q receiver, exact stock renderer method, program and guard.
   // The original q object retains its original geometry throughout.
   cooperate(owner:Mesh,geometry:BufferGeometry,forward:OriginalSortedForward){
    if(!borrowed||forwarded||early||owner!==m||geometry!==original||!stableOwner()||gain.value!==1)return false;
    forward(rest);
    forwarded=true;authorised.setDrawRange(0,Q.art);return true;
   },
   draw(allowed:()=>boolean,body:()=>void){
    if(!live()||!safe(allowed)){body();return false;}
    borrowed=true;forwarded=false;early=false;mesh.visible=true;register.visible=true;gain.value=1;info.uniformsNeedUpdate=true;
    try{body();}
    finally{
     gain.value=0;authorised.setDrawRange(0,0);info.uniformsNeedUpdate=true;mesh.visible=false;register.visible=false;
     borrowed=false;if(dead)free();
    }
    return forwarded&&live();
   },
   copyAuthored(name:string){
    if(!live()||!Q.attrs.some(a=>a.name===name))return;
    const a=authorised.getAttribute(name);return a instanceof BufferAttribute?copy(a):undefined;
   },
   dispose(){if(dead)return;dead=true;if(!borrowed)free();},
  };
 }finally{if(!pass)free();}
}
