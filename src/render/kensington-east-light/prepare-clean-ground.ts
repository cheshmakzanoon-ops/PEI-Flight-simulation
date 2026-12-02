/** Marker-free optional light preflight. No owner replacement, scene insert or draw. */
import{BufferGeometry,DataTexture,FrontSide,LessEqualDepth,Mesh,NormalBlending,REVISION,ShaderMaterial,
 type PerspectiveCamera,type Scene,type WebGLRenderer}from'three';
type Text=Readonly<{vertex:string;fragment:string}>;
type Sig=Readonly<{vertex:Readonly<{sha:string;bytes:number}>;fragment:Readonly<{sha:string;bytes:number}>}>;
type MaterialProgram=Readonly<{program:WebGLProgram;isReady:()=>boolean}>;
type Permit=Readonly<{reviewedTextureEpoch:string;verifiedStockNow:()=>boolean;verifiedFieldNow:()=>boolean}>;
type Attempt=Readonly<{renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;owner:Mesh<BufferGeometry,ShaderMaterial>;
  field:DataTexture;rawStock:Sig;exactBoundStock:Sig;authored:Text;
  signature:Sig;
  permit:Permit;compiling:()=>boolean;signal:AbortSignal}>;
const bytes=(s:string)=>new TextEncoder().encode(s);
const h=(b:Uint8Array<ArrayBuffer>)=>crypto.subtle.digest('SHA-256',b).then(raw=>Array.from(new Uint8Array(raw),v=>v.toString(16).padStart(2,'0')).join(''));
async function stages(t:Text,p:Sig){
 const names=['vertex','fragment']as const;
 const a=names.map(k=>bytes(t[k]));
 if(a.some((b,i)=>b.length!==p[names[i]].bytes))return false;
 const s=await Promise.all(a.map(h));return s.every((v,i)=>v===p[names[i]].sha);
}
const stable=(m:ShaderMaterial)=>m.visible&&!m.transparent&&m.opacity===1&&m.side===FrontSide&&m.depthTest&&m.depthWrite&&m.colorWrite&&
 !m.alphaToCoverage&&!m.alphaHash&&m.alphaTest===0&&m.depthFunc===LessEqualDepth&&m.blending===NormalBlending&&!m.wireframe&&!m.polygonOffset&&!m.stencilWrite;
export async function prepareCleanGroundLight(i:Attempt){
 if(!/^[0-9a-f]{64}$/.test(i.permit.reviewedTextureEpoch)||!i.permit.verifiedStockNow()||!i.permit.verifiedFieldNow())return;
 const {renderer:r,scene,camera,owner,signal,field}=i,g=r.getContext(),stock=owner.material,geometry=owner.geometry;
 const permit=i.permit;const originalUniforms=stock.uniforms,stockVersion=stock.version,k=stock.customProgramCacheKey;
 const source={vertex:stock.vertexShader,fragment:stock.fragmentShader};
 const get=(m:ShaderMaterial)=>(r.properties.get(m)as{currentProgram?:MaterialProgram}).currentProgram;
 const incumbent=get(stock);
 const sourceLive=()=>!signal.aborted&&REVISION==='187'&&r.getContext()===g&&typeof WebGL2RenderingContext!=='undefined'&&g instanceof WebGL2RenderingContext&&
  !g.isContextLost()&&r.getRenderTarget()===null&&!scene.overrideMaterial&&owner.parent===scene&&owner.visible&&owner.material===stock&&
  owner.geometry===geometry&&geometry.getIndex()?.count===75264&&stock.version===stockVersion&&stock.customProgramCacheKey===k&&
  stock.uniforms===originalUniforms&&stock.vertexShader===source.vertex&&stock.fragmentShader===source.fragment&&
  stable(stock)&&get(stock)===incumbent&&permit.verifiedStockNow()&&permit.verifiedFieldNow();
 const compile=()=>i.compiling()&&sourceLive();
 const linkOK=(p:MaterialProgram|undefined)=>!!p&&p.isReady()&&g.isProgram(p.program)&&g.getProgramParameter(p.program,g.LINK_STATUS)===true;
 const actual=(p:MaterialProgram)=>{
  const sh=g.getAttachedShaders(p.program)??[];
  if(sh.length!==2||g.getShaderParameter(sh[0],g.SHADER_TYPE)!==g.VERTEX_SHADER||g.getShaderParameter(sh[1],g.SHADER_TYPE)!==g.FRAGMENT_SHADER)return;
  const v=g.getShaderSource(sh[0]),f=g.getShaderSource(sh[1]);if(v&&f)return {vertex:v,fragment:f};
 };
 if(!compile()||!incumbent||!linkOK(incumbent))return;
 const orig=actual(incumbent);
 if(!orig||!(await stages(source,i.rawStock))||!compile()||!(await stages(orig,i.exactBoundStock))||!compile())return;
 const shaders=i.authored,pins=i.signature;
 const gain=Object.freeze({value:1}),tex=Object.freeze({value:field});
 const m=new ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}})as ShaderMaterial);
 let completed=false,closed=false;
 const dispose=()=>{if(!closed){closed=true;m.dispose();}};
 try{
  if(!compile())return;
  const cache=()=>k.call(stock)+'|peiair-east-foundation-light-v1';
  m.name=stock.name;m.uniforms={...originalUniforms,eastFoundationRG:tex,eastFoundationGain:gain};
  m.vertexShader=shaders.vertex;m.fragmentShader=shaders.fragment;m.customProgramCacheKey=cache;
  const c=new Mesh(geometry,m);c.layers.mask=owner.layers.mask;
  const baked=r.compile(c,camera,scene),p=get(m),mv=m.version;
  if(!p||baked.size!==1||!baked.has(m)||!g.isProgram(p.program))return;
  const expiry=performance.now()+7500;
  while(!p.isReady()){
   if(!compile()||get(m)!==p||performance.now()>=expiry)return;
   await new Promise(ok=>setTimeout(ok,20));
  }
  if(!compile()||!linkOK(p))return;
  const glsl=actual(p);
  if(!glsl||!await stages(glsl,pins)||!compile())return;
  const ready=()=>!closed&&sourceLive()&&get(m)===p&&stable(m)&&m.version===mv&&m.customProgramCacheKey===cache&&
   m.uniforms.eastFoundationGain===gain&&m.uniforms.eastFoundationRG===tex&&m.vertexShader===shaders.vertex&&m.fragmentShader===shaders.fragment;
  if(!ready())return;
  completed=true;
  return {offer:{role:'G' as const,material:m,owner,geometry,source:geometry,original:stock,parent:scene,valid:ready,armed:ready},ready,dispose};
 }finally{if(!completed)dispose();}
}
