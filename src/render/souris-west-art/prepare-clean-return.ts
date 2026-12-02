import {
 DoubleSide,LessEqualDepth,Mesh,MeshBasicMaterial,NormalBlending,Object3D,REVISION,ShaderMaterial,
 type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer,
} from 'three';
import {append296,digest} from './append296.ts';
import {PIN296 as PIN} from './clean-return-pins.ts';
import {stages} from './clean-return-stages.generated.ts';
import {copySourisReturnTail} from './clean-return-wire.ts';
import {loadDatedPond} from './dated-pond/load-dated-pond.ts';
import {prepareDatedPondSeat} from './dated-pond/seat-dated-pond.ts';

type Owner=Mesh<BufferGeometry,ShaderMaterial>;
type Program={program:WebGLProgram;isReady():boolean};
type Input=Readonly<{renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;owner:Owner;
 oldCover:BufferGeometry;oldMaterial:ShaderMaterial;signal:AbortSignal;stillDispatch():boolean}>;
const marked=(m:ShaderMaterial)=>m.visible&&!m.transparent&&!m.wireframe&&m.side===DoubleSide&&
 m.depthWrite&&m.depthTest&&m.depthFunc===LessEqualDepth&&m.colorWrite&&!m.alphaToCoverage&&!m.polygonOffset&&
 !m.premultipliedAlpha&&m.blending===NormalBlending&&m.opacity===1&&!m.lights&&m.vertexColors&&
 m.onBeforeRender===ShaderMaterial.prototype.onBeforeRender&&m.onBeforeCompile===ShaderMaterial.prototype.onBeforeCompile;
const words=(m:ShaderMaterial)=>[
 m.visible,m.transparent,m.wireframe,m.side,m.depthWrite,m.depthTest,m.depthFunc,m.colorWrite,m.alphaToCoverage,
 m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,m.premultipliedAlpha,m.blending,m.opacity,m.lights,m.vertexColors,
 m.blendEquation,m.blendEquationAlpha,m.blendSrc,m.blendDst,m.blendSrcAlpha,m.blendDstAlpha,
 m.stencilWrite,m.stencilFunc,m.stencilFuncMask,m.stencilWriteMask,m.stencilRef,m.stencilFail,m.stencilZPass,m.stencilZFail,
 m.alphaTest,m.alphaHash,m.toneMapped,m.fog,m.clipIntersection,m.clipShadows,m.clippingPlanes,m.precision,m.glslVersion,m.forceSinglePass,
];
const eq=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
const allowed=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
const exact=async (source:readonly [string,string],pins:ReadonlyArray<{bytes:number;sha:string}>)=>{
 if(!globalThis.crypto?.subtle)return false;
 return (await Promise.all(source.map(async (s,i)=>{
  const b=new TextEncoder().encode(s);
  return b.length===pins[i].bytes&&await digest(b)===pins[i].sha;
 }))).every(Boolean);
};
/** A detached, marker-free optional refinement of the actual published Cover.
 * The caller owns Dispatch admission, real Start, outer Side4/road scope, and
 * the one sorted Q replacement. No automatic selection or retry here. */
export async function prepareCleanReturn(d:Input){
 const {renderer:r,scene,camera,owner,oldCover:old,oldMaterial:A,signal}=d;
 if(REVISION!=='187'||signal.aborted||!allowed(d.stillDispatch)||!marked(A))return;
 const gl=r.getContext(),direct=r.renderBufferDirect;
 if(!(gl instanceof WebGL2RenderingContext)||gl.isContextLost()||r.getRenderTarget()!==null)return;
 const get=(m:ShaderMaterial)=>(r.properties.get(m) as {currentProgram?:Program}).currentProgram;
 const pa=get(A),av=A.version,un=A.uniforms,source=[A.vertexShader,A.fragmentShader] as const,name=A.name;
 if(!pa?.isReady()||!gl.isProgram(pa.program)||!gl.getProgramParameter(pa.program,gl.LINK_STATUS))return;
 const aWords=words(A),aCache=A.customProgramCacheKey;
 const ta=un.townWallSky,tb=un.sourisMcleanSky,gain=un.townWallGain;
 if(!(ta?.value?.isTexture&&tb?.value?.isTexture)||gain?.value!==1||Object.hasOwn(un,'sr296Mode'))return;
 const textures=[ta,tb].map(u=>({u,t:u.value,s:u.value.source,v:u.value.version,sv:u.value.source.version,data:u.value.source.data}));
 const stableContext=()=>!signal.aborted&&!gl.isContextLost()&&r.getContext()===gl&&r.getRenderTarget()===null&&
  owner.parent===scene&&owner.visible&&!scene.overrideMaterial&&owner.onBeforeRender===Object3D.prototype.onBeforeRender&&
  owner.onAfterRender===Object3D.prototype.onAfterRender&&
  PIN.nativeMatrix.every((v,i)=>Math.fround(owner.matrixWorld.elements[i])===v);
 const oldLive=()=>marked(A)&&A.version===av&&A.uniforms===un&&A.name===name&&A.customProgramCacheKey===aCache&&
  A.vertexShader===source[0]&&A.fragmentShader===source[1]&&eq(aWords,words(A))&&get(A)===pa&&pa.isReady()&&
  un.townWallSky===ta&&un.sourisMcleanSky===tb&&un.townWallGain===gain&&gain.value===1&&
  textures.every(({u,t,s,v,sv,data})=>u.value===t&&t.source===s&&t.version===v&&s.version===sv&&s.data===data);
 const dispatch=()=>r.renderBufferDirect===direct&&stableContext()&&oldLive()&&gl.isProgram(pa.program)&&allowed(d.stillDispatch);
 const attached=async (p:Program,tag:'stock'|'clean')=>{
  const a=gl.getAttachedShaders(p.program);
  if(a?.length!==2)return false;
  const data=[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].map(type=>{
   const v=a.find(w=>gl.getShaderParameter(w,gl.SHADER_TYPE)===type);
   return v&&gl.getShaderSource(v);
  });
  return typeof data[0]==='string'&&typeof data[1]==='string'&&await exact([data[0],data[1]],PIN.expanded[tag]);
 };
 if(!dispatch())return;
 // This optional source fetch never delays or retries the incumbent. A missed
 // preparation keeps the original clean return in this flight.
 const pondBytes=loadDatedPond(signal);
 if(!(await Promise.all([exact(source,PIN.raw.stock),attached(pa,'stock'),
  exact([stages.vertex,stages.fragment],PIN.raw.clean)])).every(Boolean)||!dispatch())return;
 const add=await append296(old,copySourisReturnTail(),signal);
 if(!add)return;
 const m=new ShaderMaterial().copy(Object.create(A,{uniforms:{value:{}}}) as ShaderMaterial);
 let keep=false,skip:MeshBasicMaterial|undefined,pondOpen=true;
 type Pond=NonNullable<Awaited<ReturnType<typeof prepareDatedPondSeat>>>;
 let offeredPond:Pond|undefined,pond:Pond|undefined;
 let presentPond:((p:Pond)=>boolean)|undefined;
 const pondOwner=()=>stableContext()&&oldLive()&&add.current();
 void pondBytes.then(async data=>{
  if(!data||!pondOpen||!dispatch())return;
  const candidate=await prepareDatedPondSeat(add.art,data,signal,pondOwner);
  if(!candidate)return;
  if(!pondOpen||!dispatch()||!candidate.current())candidate.release();
  else if(presentPond){if(!presentPond(candidate))candidate.release();}
  else offeredPond=candidate;
 }).catch(()=>{});
 try{
  if(!dispatch()||!add.current())return;
  m.name=name;m.vertexShader=stages.vertex;m.fragmentShader=stages.fragment;m.uniforms=un;
  const cache=A.customProgramCacheKey(), key=()=>cache+'|souris-framed-return-v1';
  m.customProgramCacheKey=key;
  const warm=new Mesh(add.art,m);warm.layers.mask=owner.layers.mask;
  const set=r.compile(warm,camera,scene),p=get(m),mv=m.version,deadline=performance.now()+7000;
  if(!p||p.program===pa.program||!gl.isProgram(p.program)||set.size!==1||!set.has(m))return;
  while(!p.isReady()){
   if(!dispatch()||!add.current()||get(m)!==p||performance.now()>=deadline)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  if(!dispatch()||!add.current()||!gl.getProgramParameter(p.program,gl.LINK_STATUS)||
   gl.getAttribLocation(p.program,'sr296Part')<0||gl.getUniformLocation(p.program,'sr296Mode')!==null||
   !await attached(p,'clean')||!dispatch()||!add.current())return;
  skip=new MeshBasicMaterial({visible:false});
  const carrier=new Mesh(add.art,skip);
  const art=()=>pond?.geometry??add.art;
  presentPond=candidate=>{
   if(pond||!pondOpen||!dispatch()||!candidate.current()||carrier.visible||carrier.parent!==scene||
      carrier.geometry!==add.art)return false;
   pond=candidate;
   carrier.geometry=art();
   return true;
  };
  carrier.visible=false;carrier.frustumCulled=false;carrier.layers.mask=owner.layers.mask;
  let freed=false;
  const current=()=>!freed&&stableContext()&&oldLive()&&add.current()&&marked(m)&&eq(aWords,words(m))&&
   m.version===mv&&m.name===name&&m.uniforms===un&&m.vertexShader===stages.vertex&&m.fragmentShader===stages.fragment&&
   m.customProgramCacheKey===key&&get(m)===p&&p.isReady()&&carrier.parent===scene&&
   (!pond||pond.current())&&carrier.geometry===art()&&!carrier.material.visible&&!carrier.frustumCulled&&carrier.layers.mask===owner.layers.mask;
  const nativeAtOwnedRow=()=>current()&&gl.isProgram(pa.program)&&gl.isProgram(p.program);
  const release=()=>{
   if(freed)return;
   freed=true;pondOpen=false;
   try{carrier.removeFromParent();}finally{
    try{pond?.release();}finally{try{m.dispose();}finally{try{skip!.dispose();}finally{add.dispose();}}}
   }
  };
  scene.add(carrier);
  if(offeredPond&&!presentPond(offeredPond))offeredPond.release();
  offeredPond=undefined;
  keep=true; // the idempotent close now owns this carrier and material
  if(!current()){release();return;}
  return Object.freeze({old,incumbent:A,get geometry(){return art();},material:m,carrier,current,nativeAtOwnedRow,release});
 }finally{
  if(!keep){pondOpen=false;offeredPond?.release();try{pond?.release();}finally{try{m.dispose();}finally{try{skip?.dispose();}finally{add.dispose();}}}}
 }
}
