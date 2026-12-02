/** Detached future East option. Called only from an already-qualified renderer.
 * This module never modifies the stock mesh, material, source map, or visibility. */
import {
 AddEquation,CustomBlending,DoubleSide,LessEqualDepth,Mesh,MeshStandardMaterial,OneFactor,REVISION,ShaderLib,ZeroFactor,
 type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer
}from'three';
import{composeEastCourse}from'./east-course-shader.ts';
import{signEastRoad,sha256}from'./sign-course-source.ts';
type Program={program:WebGLProgram;isReady:()=>boolean};
type Input=Readonly<{owner:Mesh<BufferGeometry,MeshStandardMaterial>;exists:()=>boolean;renderer:WebGLRenderer;
 camera:PerspectiveCamera;scene:Scene;signal:AbortSignal;dispatch:()=>boolean}>;
const stockKey='pei-road-surface-v3-pavement|mapped-aggregate-b1';
const oldNames=['baef5875cc2ed943578d1c324103f1d5a29b972d2bd430567ea4771ab123e881','86af7550ddc2865bf77ea56d28ef6e74602b73d395ccd5a6842a7faabb9cee30'];
const authoredNames=['8352a326dfbd389d1f998861a318a25e0fbcffcf96c5e5eb12357332962b4808','4710157d09088814ec2776bb92c7c2c116f7f788e8a9a460faea9fc1907b532e'];
const attachedPins={"A":{"vertex":{"bytes":20334,"sha":"f106d6e3add81bf4b731bc845c1cb00357374444407070fd568afedde454c3f7"},"fragment":{"bytes":90916,"sha":"94910ec89dd08d9e111c300e33639df4f595b171693afd362c8954621952432e"}},"B":{"vertex":{"bytes":20417,"sha":"3cfe7947661ad72db576107f85d2f0aa7da0b9ad56817b4e31a5d3072cf116db"},"fragment":{"bytes":93073,"sha":"dbb98e3a8b44ee2ed99d3e8e4dc8af39603ae47356a5e7c640b621e3bdcff899"}}} as const;
const digest=(v:string,f:string)=>Promise.all([sha256(new TextEncoder().encode(v)),sha256(new TextEncoder().encode(f))]);
const matches=(v:readonly string[],f:readonly string[])=>v.length===f.length&&v.every((x,i)=>x===f[i]);
const state=(m:MeshStandardMaterial)=>m.visible&&!m.transparent&&m.opacity===1&&m.side===DoubleSide&&
 m.depthTest&&m.depthWrite&&m.depthFunc===LessEqualDepth&&m.colorWrite&&m.alphaToCoverage&&
 m.polygonOffset&&m.polygonOffsetFactor===-2&&m.polygonOffsetUnits===-2&&
 m.blending===CustomBlending&&m.blendEquation===AddEquation&&m.blendEquationAlpha===AddEquation&&
 m.blendSrc===OneFactor&&m.blendDst===ZeroFactor&&m.blendSrcAlpha===ZeroFactor&&m.blendDstAlpha===OneFactor&&
 !m.wireframe&&!m.stencilWrite&&!m.alphaHash;
export async function prepareEastCourseOption(q:Input){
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
 const art=composeEastCourse(base,bank.proof);if(!art)return;
 const hs=await Promise.all([digest(base.vertex,base.fragment),digest(art.vertex,art.fragment)]);
 if(!warm()||!bank.exact()||!matches(hs[0],oldNames)||!matches(hs[1],authoredNames))return;
 const m=original.clone(),gain=Object.freeze({value:1});let closed=false,retained=false,match=false;
 const dispose=()=>{if(!closed){closed=true;m.dispose();}};
 try{
  const cache=()=>stockKey+'|pei-east-paved-ribbon-v1';
  const hook:typeof oldHook=(s,rr)=>{
   oldHook.call(original,s,rr);
   match=s.vertexShader===base.vertex&&s.fragmentShader===base.fragment;
   if(match){s.vertexShader=art.vertex;s.fragmentShader=art.fragment;s.uniforms.peiEastCourseGain=gain;}
  };
  m.customProgramCacheKey=cache;m.onBeforeCompile=hook;
  const probe=new Mesh(geometry,m);probe.layers.mask=owner.layers.mask;
  const rendered=r.compile(probe,camera,scene),p=get(m),rev=m.version,deadline=performance.now()+7200;
  if(!p||!match||!g.isProgram(p.program)||rendered.size!==1||!rendered.has(m))return;
  while(!p.isReady()){
   if(!warm()||get(m)!==p||performance.now()>=deadline)return;
   await new Promise(ok=>setTimeout(ok,20));
  }
  if(!warm()||!bank.exact()||!link(p)||g.getUniformLocation(p.program,'peiEastCourseGain')===null||!await attached(p,'B')||!warm()||!bank.exact())return;
  const current=()=>!closed&&live()&&bank.live()&&match&&get(m)===p&&p.isReady()&&m.version===rev&&
   m.onBeforeCompile===hook&&m.customProgramCacheKey===cache&&state(m);
  if(!current())return;
  retained=true;
  return {owner,geometry,original,parent,material:m,ready:()=>current()&&bank.exact(),seal:()=>current()&&bank.seal(),current,dispose};
 }finally{if(!retained)dispose();}
}
