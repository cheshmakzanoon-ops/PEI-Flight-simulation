/** Detached historical Victoria Street West material. Called only from an already-qualified renderer.
 * This module never modifies the stock mesh, material, source map, or visibility. */
import {
 AddEquation,CustomBlending,DoubleSide,LessEqualDepth,Mesh,MeshStandardMaterial,OneFactor,REVISION,ShaderLib,ZeroFactor,
 type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer
}from'three';
import{composeHistoricalVictoriaRoad}from'./compose-historical-victoria-road.ts';
import{signEastRoad,sha256}from'../kensington-east-course/sign-course-source.ts';
type Program={program:WebGLProgram;isReady:()=>boolean};
type Input=Readonly<{owner:Mesh<BufferGeometry,MeshStandardMaterial>;exists:()=>boolean;renderer:WebGLRenderer;
 camera:PerspectiveCamera;scene:Scene;signal:AbortSignal;dispatch:()=>boolean}>;
const stockKey='pei-road-surface-v3-pavement|mapped-aggregate-b1';
const oldNames=["baef5875cc2ed943578d1c324103f1d5a29b972d2bd430567ea4771ab123e881","86af7550ddc2865bf77ea56d28ef6e74602b73d395ccd5a6842a7faabb9cee30"];
const authoredNames=["dbf8cdff9a0c037f313008e93454901d367b197b5256cc9a0d49ccec1d8d2612","5fceae49cb222572051d8cd119f48f88480ce0e9cae11499dbf006c27e0e2596"];
const attachedPins={"A":{"vertex":{"bytes":20334,"sha":"f106d6e3add81bf4b731bc845c1cb00357374444407070fd568afedde454c3f7"},"fragment":{"bytes":90916,"sha":"94910ec89dd08d9e111c300e33639df4f595b171693afd362c8954621952432e"}},"B":{"vertex":{"bytes":20432,"sha":"17e39909e1178bb7f6b5dcc1f33910b01505eb7fc69daf1b4f2ea0800657ad11"},"fragment":{"bytes":92537,"sha":"4d8497ef3acff06412de975bfa3e021aa9d74576959a49c0964d032c9b086693"}}} as const;
const digest=(v:string,f:string)=>Promise.all([sha256(new TextEncoder().encode(v)),sha256(new TextEncoder().encode(f))]);
const matches=(v:readonly string[],f:readonly string[])=>v.length===f.length&&v.every((x,i)=>x===f[i]);
const state=(m:MeshStandardMaterial)=>m.visible&&!m.transparent&&m.opacity===1&&m.side===DoubleSide&&
 m.depthTest&&m.depthWrite&&m.depthFunc===LessEqualDepth&&m.colorWrite&&m.alphaToCoverage&&
 m.polygonOffset&&m.polygonOffsetFactor===-2&&m.polygonOffsetUnits===-2&&
 m.blending===CustomBlending&&m.blendEquation===AddEquation&&m.blendEquationAlpha===AddEquation&&
 m.blendSrc===OneFactor&&m.blendDst===ZeroFactor&&m.blendSrcAlpha===ZeroFactor&&m.blendDstAlpha===OneFactor&&
 !m.wireframe&&!m.stencilWrite&&!m.alphaHash;
export async function prepareHistoricalVictoriaRoad(q:Input){
 const {renderer:r,camera,scene,owner,signal}=q, g=r.getContext(),original=owner.material,geometry=owner.geometry,parent=owner.parent;
 if(REVISION!=='187'||!(g instanceof WebGL2RenderingContext)||!parent||!state(original)||!q.exists()||!q.dispatch())return;
 const model=()=>owner.matrixWorld.elements.map(Math.fround);
 const get=(x:MeshStandardMaterial)=>(r.properties.get(x)as {currentProgram?:Program}).currentProgram;
 const incumbent=get(original),oldVer=original.version,oldHook=original.onBeforeCompile,oldKey=original.customProgramCacheKey;
 const link=(p:Program|undefined)=>!!p&&p.isReady()&&g.isProgram(p.program)&&g.getProgramParameter(p.program,g.LINK_STATUS)===true;
 const attached=async(p:Program,kind:'A'|'B')=>{
  const a=g.getAttachedShaders(p.program)??[];
  if(a.length!==2||g.getShaderParameter(a[0],g.SHADER_TYPE)!==g.VERTEX_SHADER||g.getShaderParameter(a[1],g.SHADER_TYPE)!==g.FRAGMENT_SHADER)return false;
  const [v,f]=a.map(q=>g.getShaderSource(q));
  if(!v||!f)return false;
  const p0=attachedPins[kind];if(v.length!==p0.vertex.bytes||f.length!==p0.fragment.bytes)return false;
  return matches(await digest(v,f),[p0.vertex.sha,p0.fragment.sha]);
 };
 const live=()=>!signal.aborted&&r.getContext()===g&&!g.isContextLost()&&r.getRenderTarget()===null&&!scene.overrideMaterial&&
  q.exists()&&owner.parent===parent&&owner.geometry===geometry&&owner.material===original&&owner.visible&&
  original.version===oldVer&&original.onBeforeCompile===oldHook&&original.customProgramCacheKey===oldKey&&
  oldKey.call(original)===stockKey&&state(original)&&get(original)===incumbent;
 const warm=()=>live()&&q.dispatch();
 if(!warm()||!incumbent||!link(incumbent)||!await attached(incumbent,'A')||!warm())return;
 const bank=await signEastRoad(geometry,model,signal);if(!bank||!bank.exact()||!warm())return;
 const before={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}};
 oldHook.call(original,before as Parameters<typeof oldHook>[0],r);
 const base={vertex:before.vertexShader,fragment:before.fragmentShader};
 const art=await composeHistoricalVictoriaRoad(base,{positions:'781b840e4e36db964e4cf2f54f00fb786b2e6521853222445d9e5a56a9a65423',source:'5131b73594adabc5266c2d04e877927694c0de869da2c3f13d8879ff74810f82',vertices:9258});if(!art)return;
 const hs=await Promise.all([digest(base.vertex,base.fragment),digest(art.vertex,art.fragment)]);
 if(!warm()||!bank.exact()||!matches(hs[0],oldNames)||!matches(hs[1],authoredNames))return;
 const m=original.clone();let closed=false,retained=false,match=false;
 const dispose=()=>{if(!closed){closed=true;m.dispose();}};
 try{
  const cache=()=>stockKey+'|pei-historical-victoria-street-west-r2-west-span';
  const hook:typeof oldHook=(s,rr)=>{
   oldHook.call(original,s,rr);
   match=s.vertexShader===base.vertex&&s.fragmentShader===base.fragment;
   if(match){s.vertexShader=art.vertex;s.fragmentShader=art.fragment;}
  };
  m.customProgramCacheKey=cache;m.onBeforeCompile=hook;
  const probe=new Mesh(geometry,m);probe.layers.mask=owner.layers.mask;
  const rendered=r.compile(probe,camera,scene),p=get(m),rev=m.version,deadline=performance.now()+7200;
  if(!p||!match||!g.isProgram(p.program)||rendered.size!==1||!rendered.has(m))return;
  while(!p.isReady()){
   if(!warm()||get(m)!==p||performance.now()>=deadline)return;
   await new Promise(ok=>setTimeout(ok,20));
  }
  if(!warm()||!bank.exact()||!link(p)||!await attached(p,'B')||!warm()||!bank.exact())return;
  const current=()=>!closed&&live()&&bank.live()&&match&&get(m)===p&&p.isReady()&&m.version===rev&&
   m.onBeforeCompile===hook&&m.customProgramCacheKey===cache&&state(m);
  if(!current())return;
  retained=true;
  return {owner,geometry,original,parent,material:m,ready:()=>current()&&bank.exact(),seal:()=>current()&&bank.seal(),current,dispose};
 }finally{if(!retained)dispose();}
}
