import {AddEquation,CustomBlending,DoubleSide,Mesh,OneFactor,REVISION,ShaderLib,ZeroFactor,
 type BufferGeometry,type MeshStandardMaterial,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import {composeMapleLayered,MAPLE,type ShaderPair} from './maple-asphalt-shader.ts';
import {R_HOOKS} from './maple-road-pins.ts';
import {roadDigest,signRoadFinish} from './sign-road-finish.ts';
import {type Offer} from './dual-maple-draw.ts';
import {type RoadFinishLease} from './road-finish-session.ts';
type WorldRoad=Mesh<BufferGeometry,MeshStandardMaterial>;
type Linked={program:WebGLProgram;isReady:()=>boolean};
type Input=Readonly<{owner:WorldRoad;r:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;
 signal:AbortSignal;present:()=>boolean;exists:()=>boolean}>;
const finishKey='|maple-lane-weathered-asphalt-v1';
const oldKey='pei-road-surface-v3-pavement|mapped-aggregate-b1';
const coverage=(m:MeshStandardMaterial)=>m.visible&&!m.transparent&&m.side===DoubleSide&&!m.wireframe&&m.depthTest&&m.depthWrite&&
 m.alphaToCoverage&&m.polygonOffset&&m.polygonOffsetFactor===-2&&m.polygonOffsetUnits===-2&&m.blending===CustomBlending&&
 m.blendEquation===AddEquation&&m.blendSrc===OneFactor&&m.blendDst===ZeroFactor&&
 m.blendEquationAlpha===AddEquation&&m.blendSrcAlpha===ZeroFactor&&m.blendDstAlpha===OneFactor;
const shaderHash=(p:ShaderPair)=>Promise.all([p.vertex,p.fragment].map(x=>roadDigest(new TextEncoder().encode(x))));
export async function prepareRoadFinish<F extends object>(i:Input):Promise<RoadFinishLease<F,Offer>|undefined>{
 const {r,scene,camera,owner,signal}=i,stock=owner.material,geometry=owner.geometry,gl=r.getContext(),parent=owner.parent;
 const get=(m:MeshStandardMaterial)=>(r.properties.get(m)as {currentProgram?:Linked}).currentProgram;
 const incumbent=get(stock),version=stock.version,key=stock.customProgramCacheKey,hook=stock.onBeforeCompile;
 if(!parent||REVISION!=='187'||typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext))return;
 const link=(p:Linked|undefined)=>!!p&&p.isReady()&&gl.isProgram(p.program)&&gl.getProgramParameter(p.program,gl.LINK_STATUS)===true;
 const source=()=>!signal.aborted&&r.getContext()===gl&&!gl.isContextLost()&&r.getRenderTarget()===null&&!scene.overrideMaterial&&
  i.exists()&&owner.parent===parent&&owner.geometry===geometry&&owner.material===stock&&owner.visible&&stock.version===version&&
  stock.onBeforeCompile===hook&&stock.customProgramCacheKey===key&&key.call(stock)===oldKey&&coverage(stock)&&get(stock)===incumbent;
 const dispatch=()=>i.present()&&source();
 if(!dispatch()||!link(incumbent))return;
 const matrix=()=>owner.matrixWorld.elements.map(Math.fround);
 const bank=await signRoadFinish(geometry,matrix,signal);
 if(!bank||!dispatch())return;
 const base={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}};
 hook.call(stock,base as Parameters<typeof hook>[0],r);
 const old={vertex:base.vertexShader,fragment:base.fragmentShader};
 const next=composeMapleLayered(old,{rows:geometry.getAttribute('position').count,model:matrix(),positionSha:bank.position,spanSha:bank.span});
 if(!next)return;
 const pins=await Promise.all([shaderHash(old),shaderHash(next)]);
 if(!dispatch()||!bank.deep()||pins.some((x,j)=>x.some((w,k)=>w!==R_HOOKS[j?'B':'A'][k])))return;
 const m=stock.clone(),gain=Object.freeze({value:1}),cache=()=>oldKey+finishKey;
 let keep=false,ok=false,closed=false;
 try{
  m.customProgramCacheKey=cache;
  m.onBeforeCompile=(shader,r0)=>{
   hook.call(stock,shader,r0);
   ok=shader.vertexShader===old.vertex&&shader.fragmentShader===old.fragment;
   if(!ok)return;
   shader.vertexShader=next.vertex;shader.fragmentShader=next.fragment;shader.uniforms.mapleLayerGain=gain;
  };
  const carrier=new Mesh(geometry,m);carrier.layers.mask=owner.layers.mask;
  const compiled=r.compile(carrier,camera,scene),p=get(m),rev=m.version;
  if(!p||!ok||compiled.size!==1||!compiled.has(m)||!gl.isProgram(p.program))return;
  const end=performance.now()+7500;
  while(!p.isReady()){
   if(!dispatch()||get(m)!==p||performance.now()>=end)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  if(!dispatch()||!link(p)||!bank.deep()||gl.getUniformLocation(p.program,'mapleLayerGain')===null)return;
  const holding=()=>!closed&&ok&&source()&&bank.live()&&m.version===rev&&m.customProgramCacheKey===cache&&coverage(m)&&get(m)===p;
  if(!holding())return;
  const offer:Offer={role:'R',owner,parent,source:geometry,original:stock,geometry,material:m,
    valid:holding,armed:holding,needsQ:true};
  keep=true;
  return {ready:()=>holding()&&bank.deep(),seal:()=>holding()&&bank.seal(),offer:()=>holding()?offer:undefined,
    close(){if(!closed){closed=true;m.dispose();}}};
 }finally{if(!keep)m.dispose();}
}
