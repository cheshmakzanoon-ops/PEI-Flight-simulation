import {
 ACESFilmicToneMapping,DoubleSide,LessEqualDepth,Mesh,MeshBasicMaterial,NormalBlending,Object3D,REVISION,ShaderMaterial,SRGBColorSpace,Vector4,type BufferAttribute,type BufferGeometry,
 type PerspectiveCamera,type Scene,type WebGLRenderer
} from 'three';
import {appendIndexedSouris} from './indexed-tail.ts';
import {makeSealOnlyOption} from './seal-only-option.ts';
import {composeNeutralSourisCover} from './sourced-cover-composer.ts';
import {readSourisCoverOption} from './sourced-cover-option.ts';
import {composeWestSiding} from './souris-west-siding.ts';
type Owner=Mesh<BufferGeometry,ShaderMaterial>;
type Program={program:WebGLProgram;isReady:()=>boolean};
type Input=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;mesh:Owner;
 geometry:BufferGeometry;stockSource:()=>boolean;signal:AbortSignal;
 geometryPin:Parameters<typeof appendIndexedSouris>[2];matrix:readonly number[];
 sourceShader:readonly [string,string];resultShader:readonly [string,string];resultIndex:string;
 tail:Readonly<Record<string,BufferAttribute>>;
 faces:Parameters<typeof composeWestSiding>[2];
 onCoverReady?:(input:Readonly<{geometry:BufferGeometry;material:ShaderMaterial;stillDispatch():boolean}>)=>void;
}>;
const b64=(a:Uint8Array)=>[...a].map(b=>b.toString(16).padStart(2,'0')).join('');
const hash=async (b:Uint8Array<ArrayBuffer>)=>b64(new Uint8Array(await crypto.subtle.digest('SHA-256',b)));
const textHash=(v:string)=>hash(new TextEncoder().encode(v));
const stockSurface=(m:ShaderMaterial)=>m.visible&&!m.transparent&&!m.wireframe&&m.side===DoubleSide&&
 m.depthWrite&&m.depthTest&&m.depthFunc===LessEqualDepth&&m.colorWrite&&!m.alphaToCoverage&&!m.polygonOffset&&
 !m.premultipliedAlpha&&m.blending===NormalBlending&&m.opacity===1&&m.lights===false&&m.vertexColors;
const arrayHash=(b:ArrayBufferView)=>hash(new Uint8Array(b.buffer,b.byteOffset,b.byteLength).slice());
/** Detached gate: explicit branch only, no fallback texture or open-ended retry.
 * Callers must leave the original bundle untouched until native review passes.
 * No routing, UI, delayed activation, or new sorted rows are installed here. */
export async function prepareSashVariant(o:Input){
 const {renderer:r,scene,camera,mesh,geometry,geometryPin:pin,tail,signal}=o;
 const stock=mesh.material;
 if(REVISION!=='187'||signal.aborted||!(stock instanceof ShaderMaterial)||mesh.parent!==scene||!o.stockSource())return;
 const gl=r.getContext();
 if(!(gl instanceof WebGL2RenderingContext)||gl.isContextLost()||r.getRenderTarget()!==null||scene.overrideMaterial)return;
 const originalDirect=r.renderBufferDirect,viewport=new Vector4();
 const renderShape=()=>r.domElement.width===1080&&r.domElement.height===700&&r.getPixelRatio()===1&&
  r.outputColorSpace===SRGBColorSpace&&r.toneMapping===ACESFilmicToneMapping&&r.toneMappingExposure===1&&
  r.capabilities.logarithmicDepthBuffer&&!r.capabilities.reversedDepthBuffer&&!r.xr.enabled&&!r.xr.isPresenting&&
  !r.getScissorTest()&&r.sortObjects&&r.autoClear&&r.autoClearColor&&r.autoClearDepth&&!r.shadowMap.enabled&&
  !r.localClippingEnabled&&r.clippingPlanes.length===0&&camera.parent===null&&camera.layers.mask===1&&
  !camera.reversedDepth&&camera.fov===53&&camera.near===.08&&camera.far===350000&&
  camera.aspect===1080/700&&camera.view===null&&camera.zoom===1&&camera.filmOffset===0&&
  (r.getViewport(viewport),viewport.x===0&&viewport.y===0&&viewport.z===1080&&viewport.w===700);
 const framebuffer=()=>{
  const a=gl.getContextAttributes();
  return a?.antialias===true&&a.depth===true&&a.alpha===true&&gl.getParameter(gl.SAMPLES)===4&&
   gl.getParameter(gl.DEPTH_BITS)===24&&gl.getParameter(gl.ALPHA_BITS)===8&&
   gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null;
 };
 const get=(m:ShaderMaterial)=>(r.properties.get(m) as {currentProgram?:Program}).currentProgram;
 const oldProgram=get(stock);
 if(!oldProgram||!oldProgram.isReady()||!gl.isProgram(oldProgram.program)||
    !gl.getProgramParameter(oldProgram.program,gl.LINK_STATUS))return;
 const vs=stock.vertexShader,fs=stock.fragmentShader,uniforms=stock.uniforms,version=stock.version;
 const tintGain=uniforms.townWallGain,skyA=uniforms.townWallSky,skyB=uniforms.sourisMcleanSky;
 const texA=skyA?.value,texB=skyB?.value;
 if(tintGain?.value!==1||texA?.isTexture!==true||texB?.isTexture!==true)return;
 const textureState=[texA.source,texB.source,texA.version,texB.version,
  texA.source.version,texB.source.version,texA.source.data,texB.source.data];
 const uniformsStill=()=>uniforms.townWallGain===tintGain&&tintGain.value===1&&uniforms.townWallSky===skyA&&
  uniforms.sourisMcleanSky===skyB&&skyA.value===texA&&skyB.value===texB&&texA.source===textureState[0]&&
  texB.source===textureState[1]&&texA.version===textureState[2]&&texB.version===textureState[3]&&
  texA.source.version===textureState[4]&&texB.source.version===textureState[5]&&
  texA.source.data===textureState[6]&&texB.source.data===textureState[7];
 const sameState=()=>!signal.aborted&&mesh.parent===scene&&mesh.material===stock&&mesh.visible&&!scene.overrideMaterial&&
  mesh.onBeforeRender===Object3D.prototype.onBeforeRender&&mesh.onAfterRender===Object3D.prototype.onAfterRender&&
  stock.onBeforeRender===ShaderMaterial.prototype.onBeforeRender&&stock.onBeforeCompile===ShaderMaterial.prototype.onBeforeCompile&&
  stock.vertexShader===vs&&stock.fragmentShader===fs&&stock.uniforms===uniforms&&stock.version===version&&
  stockSurface(stock)&&uniformsStill()&&renderShape()&&
  r.getContext()===gl&&!gl.isContextLost()&&r.getRenderTarget()===null&&get(stock)===oldProgram&&o.matrix.length===16&&
  mesh.matrixWorld.elements.every((n,i)=>Math.fround(n)===o.matrix[i]);
 const preparing=()=>sameState()&&framebuffer()&&o.stockSource()&&r.renderBufferDirect===originalDirect;
 if(!preparing())return;
 const source=await Promise.all([textHash(vs),textHash(fs)]);
 if(!preparing()||source.some((s,i)=>s!==o.sourceShader[i]))return;
 const shader=composeWestSiding(vs,fs,o.faces,pin.stockRows);
 if(!shader)return;
 const result=await Promise.all([textHash(shader.vertex),textHash(shader.fragment)]);
 if(!preparing()||result.some((s,i)=>s!==o.resultShader[i]))return;
 const resultMesh=await appendIndexedSouris(geometry,tail,pin,signal);
 if(!resultMesh)return;
 const z=resultMesh.geometry,E=z.index;
 let skip:MeshBasicMaterial|undefined,keepGeometry=false;
 const validBank=()=>resultMesh.sourceCurrent(true)&&resultMesh.candidateCurrent(true);
 type ShaderPair=Readonly<{vertex:string;fragment:string}>;
 const buildMaterial=async (pair:ShaderPair,keyPart:string,fence:()=>boolean)=>{
  if(!fence())return;
  const m=new ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}}) as ShaderMaterial);
  let kept=false;
  try{
   m.uniforms=uniforms;m.vertexShader=pair.vertex;m.fragmentShader=pair.fragment;
   m.name=stock.name; // the stock shader preamble and uniforms remain shared
   const key=stock.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'|pei-souris-west-original-shell-recesses-v1'+keyPart;
   const warm=new Mesh(z,m);warm.layers.mask=mesh.layers.mask;
   const compiled=r.compile(warm,camera,scene),p=get(m);
   if(compiled.size!==1||!compiled.has(m)||!p||!gl.isProgram(p.program))return;
   const end=performance.now()+7000;
   while(!p.isReady()){
    if(!fence()||get(m)!==p||performance.now()>=end)return;
    await new Promise(resolve=>setTimeout(resolve,20));
   }
   if(!fence()||!validBank()||get(m)!==p||!gl.getProgramParameter(p.program,gl.LINK_STATUS)||
      gl.getAttribLocation(p.program,'swSiding')<0)return;
   const versionArt=m.version,compiledKey=m.customProgramCacheKey;
   const alive=()=>stockSurface(m)&&m.version===versionArt&&m.customProgramCacheKey===compiledKey&&
    m.onBeforeCompile===stock.onBeforeCompile&&m.onBeforeRender===stock.onBeforeRender&&
    m.uniforms===uniforms&&m.vertexShader===pair.vertex&&m.fragmentShader===pair.fragment&&
    get(m)===p&&p.isReady()&&gl.isProgram(p.program);
   kept=true;
   return {material:m,alive};
  }finally{if(!kept)m.dispose();}
 };
 let incumbent:Awaited<ReturnType<typeof buildMaterial>>;
 try{
  if(!E||await arrayHash(E.array)!==o.resultIndex||!preparing()||!validBank())return;
  incumbent=await buildMaterial(shader,'',preparing);
  if(!incumbent)return;
  const base=incumbent;
  skip=new MeshBasicMaterial({visible:false});
  const upload=new Mesh<BufferGeometry,ShaderMaterial|MeshBasicMaterial>(z,skip);
  upload.visible=false;upload.frustumCulled=false;upload.layers.mask=mesh.layers.mask;
  let active=true;
  const aliveBank=()=>active&&sameState()&&mesh.geometry===geometry&&resultMesh.sourceCurrent()&&resultMesh.candidateCurrent();
  const branch=(a:typeof base)=>({source:geometry,art:z,material:a.material,carrier:upload,current:()=>aliveBank()&&a.alive()});
  const baseBranch=branch(base);
  type OptionBranch=Readonly<{eligible:()=>boolean;release:()=>void;candidate:ReturnType<typeof branch>}>;
  const options=makeSealOnlyOption<OptionBranch>(), optionAbort=new AbortController();
  const optionSignal=AbortSignal.any([signal,optionAbort.signal]);
  const optionFence=()=>active&&options.mayPrepare()&&!optionSignal.aborted&&preparing()&&base.alive();
  const armed=()=>active&&preparing()&&base.alive()&&validBank();
  let begunOption=false;
  keepGeometry=true;
  return {
   carrier:upload,armed,
   warmOption(){
    if(begunOption||!optionFence())return;
    begunOption=true;
    void (async()=>{
     // The owner already has a ready incumbent before this independent request.
     const option=await readSourisCoverOption(optionSignal);
     if(!option||!optionFence())return;
     const pair=composeNeutralSourisCover(shader.vertex,shader.fragment,option.plane,'shader-owned');
     if(!pair)return;
     const sh=await Promise.all([textHash(pair.vertex),textHash(pair.fragment)]);
     if(!optionFence()||sh.some((hash,i)=>hash!==option.shaders[i]))return;
     const art=await buildMaterial(pair,'|source-cover-182-v1',optionFence);
     if(!art)return;
     const alternate=branch(art);
     // A compiled optional material shares the existing buffer and carrier.
     const offered=options.offer({candidate:alternate,eligible:()=>active&&preparing()&&art.alive(),
       release:()=>art.material.dispose()});
     if(offered&&o.onCoverReady)try{o.onCoverReady(Object.freeze({
       geometry:z,material:art.material,stillDispatch:()=>optionFence()&&art.alive()
     }));}catch{/* refinement must not veto the previously offered Cover */}
    })().catch(()=>{ /* A failed enhancement leaves the original windows ready. */ });
   },
   seal(){
    if(!armed()||!options.seal())return false;
    optionAbort.abort(); // bounded; leave the elected linked material owned.
    return true;
   },
   baseline:()=>options.status()!=='open'&&baseBranch.current()?baseBranch:undefined,
   electedMaterial(){
    // Selected only at the exact Q draw. A dead cover cannot change the
    // common baseline geometry, material ownership, sort row, or painter.
    return options.current(art=>art.candidate.current())?.candidate.material;
   },
   dispose(){
    if(!active)return;
    active=false;optionAbort.abort();
    upload.removeFromParent();
    try{options.close();}
    finally{try{base.material.dispose();}finally{skip?.dispose();z.dispose();}}
   }
  };
 }finally{
  if(!keepGeometry){skip?.dispose();incumbent?.material.dispose();z.dispose();}
 }
}
