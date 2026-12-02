/** Pure prospective warm path. Does not add any mesh or replace a renderer call. */
import {BufferGeometry,DoubleSide,LessEqualDepth,Mesh,REVISION,ShaderMaterial,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import {appendPackedFold} from './prepare-packed-fold.ts';
type Pair=Readonly<{vertex:string;fragment:string}>;
type Link={program:WebGLProgram;isReady:()=>boolean};
type Input=Readonly<{r:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:Mesh<BufferGeometry,ShaderMaterial>;
 published:BufferGeometry;prior:ShaderMaterial;tail:Parameters<typeof appendPackedFold>[1];shader:Pair;priorHash:readonly [string,string];
 cleanHash:readonly [string,string];dispatch:()=>boolean;present:()=>boolean;signal:AbortSignal}>;
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const renderState=(m:ShaderMaterial)=>m.visible&&!m.transparent&&!m.lights&&m.vertexColors&&m.side===DoubleSide&&m.opacity===1&&
 m.depthWrite&&m.depthTest&&m.depthFunc===LessEqualDepth&&!m.alphaToCoverage&&m.colorWrite&&!m.wireframe&&!m.polygonOffset;
export async function prepareCleanFold(i:Input){
 const {r,scene,camera,prior,signal,source,shader}=i,gl=r.getContext();
 const get=(m:ShaderMaterial)=>(r.properties.get(m)as {currentProgram?:Link}).currentProgram;
 const program=get(prior),u=prior.uniforms,rev=prior.version,key=prior.customProgramCacheKey;
 const pair=[prior.vertexShader,prior.fragmentShader]as const;
 const linked=(p:Link|undefined)=>!!p&&p.isReady()&&gl.isProgram(p.program)&&gl.getProgramParameter(p.program,gl.LINK_STATUS)===true;
 const present=()=>REVISION==='187'&&!signal.aborted&&typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext&&
  r.getContext()===gl&&!gl.isContextLost()&&!scene.overrideMaterial&&r.getRenderTarget()===null&&source.parent===scene&&source.visible&&
  prior.uniforms===u&&prior.version===rev&&prior.customProgramCacheKey===key&&prior.vertexShader===pair[0]&&prior.fragmentShader===pair[1]&&
  renderState(prior)&&get(prior)===program&&i.present();
 const dispatch=()=>i.dispatch()&&present();
 if(!dispatch()||!linked(program)||/foldMode|foldFlat|MV_Transom|MV_Bars/.test(shader.vertex+shader.fragment))return;
 const h=await Promise.all([...pair,shader.vertex,shader.fragment].map(hash));
 if(!dispatch()||h.some((x,j)=>x!==(j<2?i.priorHash[j]:i.cleanHash[j-2])))return;
 const kit=await appendPackedFold(i.published,i.tail,()=>source.matrixWorld.elements.map(Math.fround),signal);
 if(!kit)return;
 const m=new ShaderMaterial().copy(Object.create(prior,{uniforms:{value:{}}})as ShaderMaterial);
 let kept=false,closed=false;
 const dispose=()=>{if(!closed){closed=true;try{m.dispose();}finally{kit.geometry.dispose();}}};
 try{
  if(!dispatch()||!kit.valid(true))return;
  m.name=prior.name;m.uniforms=u;m.vertexShader=shader.vertex;m.fragmentShader=shader.fragment;
  const cache=()=>key.call(prior)+'|maple-lane-folded-frontage-v1';m.customProgramCacheKey=cache;
  const boot=new Mesh(kit.geometry,m);boot.layers.mask=source.layers.mask;
  const check=r.compile(boot,camera,scene),p=get(m),now=m.version;
  if(!p||check.size!==1||!check.has(m)||!gl.isProgram(p.program))return;
  const timeout=performance.now()+7500;
  while(!p.isReady()){
   if(!dispatch()||performance.now()>=timeout||get(m)!==p)return;
   await new Promise(done=>setTimeout(done,20));
  }
  const valid=(deep=false)=>!closed&&present()&&kit.valid(deep)&&renderState(m)&&m.version===now&&m.uniforms===u&&
   m.vertexShader===shader.vertex&&m.fragmentShader===shader.fragment&&m.customProgramCacheKey===cache&&get(m)===p;
  if(!dispatch()||!valid(true)||!linked(p)||gl.getAttribLocation(p.program,'mapleArt')<0||
   gl.getUniformLocation(p.program,'foldMode')!==null||gl.getAttribLocation(p.program,'foldArt')>=0)return;
  kept=true;return {material:m,geometry:kit.geometry,valid,dispose};
 }finally{if(!kept)dispose();}
}
