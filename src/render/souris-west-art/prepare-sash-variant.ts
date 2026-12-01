import {
 ACESFilmicToneMapping,DoubleSide,LessEqualDepth,Mesh,MeshBasicMaterial,NormalBlending,Object3D,REVISION,ShaderMaterial,SRGBColorSpace,Vector4,type BufferAttribute,type BufferGeometry,
 type PerspectiveCamera,type Scene,type WebGLRenderer
} from 'three';
import {appendIndexedSouris} from './indexed-tail.ts';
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
 let m:ShaderMaterial|undefined,skip:MeshBasicMaterial|undefined,kept=false;
 try{
  if(!E||await arrayHash(E.array)!==o.resultIndex||!preparing()||!resultMesh.sourceCurrent(true)||!resultMesh.candidateCurrent(true))return;
  // Default ShaderMaterial.copy clones Texture uniforms and increments shared
  // Texture source versions. Clone state with zero uniforms, then share live refs.
  m=new ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}}) as ShaderMaterial);
  m.uniforms=uniforms;m.vertexShader=shader.vertex;m.fragmentShader=shader.fragment;
  m.name=stock.name; // preserve the inherited native shader preamble name
  const key=stock.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'|pei-souris-west-original-shell-recesses-v1';
  const warm=new Mesh(z,m);warm.layers.mask=mesh.layers.mask;
  const compiled=r.compile(warm,camera,scene),p=get(m);
  if(compiled.size!==1||!compiled.has(m)||!p||!gl.isProgram(p.program))return;
  const end=performance.now()+7000;
  while(!p.isReady()){
   if(!preparing()||get(m)!==p||performance.now()>=end)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  if(!preparing()||!resultMesh.sourceCurrent(true)||!resultMesh.candidateCurrent(true)||get(m)!==p||
    !gl.getProgramParameter(p.program,gl.LINK_STATUS)||gl.getAttribLocation(p.program,'swSiding')<0)return;
  skip=new MeshBasicMaterial({visible:false});
  // No carrier is visible or attached during this phase. The owner can install
  // it once, outside a renderer invocation, then the painter only uploads its geometry.
  const upload=new Mesh<BufferGeometry,ShaderMaterial|MeshBasicMaterial>(z,skip);
  upload.visible=false;upload.frustumCulled=false;upload.layers.mask=mesh.layers.mask;
  const material=m;
  const versionArt=m.version,compiledKey=m.customProgramCacheKey;
  const artStill=()=>stockSurface(material)&&material.version===versionArt&&material.customProgramCacheKey===compiledKey&&
   material.onBeforeCompile===stock.onBeforeCompile&&material.onBeforeRender===stock.onBeforeRender&&
   material.uniforms===uniforms&&material.vertexShader===shader.vertex&&material.fragmentShader===shader.fragment&&
   get(material)===p&&p.isReady()&&gl.isProgram(p.program);
  let active=true;
  kept=true;
  return {
   source:geometry,art:z,material,carrier:upload,
   armed:()=>active&&preparing()&&artStill()&&resultMesh.sourceCurrent(true)&&resultMesh.candidateCurrent(true), // one-time byte fence
   current:()=>active&&sameState()&&mesh.geometry===geometry&&resultMesh.sourceCurrent()&&resultMesh.candidateCurrent()&&artStill(),
   dispose(){if(!active)return;active=false;upload.removeFromParent();material.dispose();skip?.dispose();z.dispose();}
  };
 }finally{
  if(!kept){skip?.dispose();m?.dispose();z.dispose();}
 }
}
