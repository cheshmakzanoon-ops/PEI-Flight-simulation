/** Detached draft. The current #860 package still owns the Q geometry and
 * carrier; the optional district extension owns one additional material. */
import {Material,Mesh,REVISION,ShaderMaterial,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
import type {Prepared} from '../kensington-east-buildings/prepare-clean-facades.ts';
import type {Offer} from '../kensington-east-buildings/sorted-east.ts';
type Stages={vertex:string;fragment:string};
type Pins=Readonly<{vertex:Readonly<{bytes:number;sha:string}>;fragment:Readonly<{bytes:number;sha:string}>}>;
const hash=async(s:string)=>{
 const a=new TextEncoder().encode(s),h=new Uint8Array(await crypto.subtle.digest('SHA-256',a));
 return {bytes:a.length,sha:Array.from(h,x=>x.toString(16).padStart(2,'0')).join('')};
};
const check=(a:Awaited<ReturnType<typeof hash>>,b:Readonly<{bytes:number;sha:string}>)=>a.bytes===b.bytes&&a.sha===b.sha;
type Native={program:WebGLProgram;isReady:()=>boolean};

export async function prepareDistrictFromReleased(i:Readonly<{
 base:Prepared;renderer:WebGLRenderer;camera:PerspectiveCamera;scene:Scene;
 preflightCharts:readonly (readonly number[])[];ownedDispatch:()=>boolean;signal:AbortSignal;
 derive:(released:Stages)=>Promise<Stages|undefined>;linkedPins:Pins;
}>){
 const {base,renderer:r,camera,scene,signal}=i,g=r.getContext();
 if(REVISION!=='187'||base.context!==g||!(g instanceof WebGL2RenderingContext))return;
 const cold=()=>!signal.aborted&&!g.isContextLost()&&i.ownedDispatch()&&base.ready();
 if(!cold())return;
 // Pure reuse of the exact prepared carrier. Zero mode and zero reveal are
 // assigned only during the synchronous inspection; no world body is called.
 const proof=base.withOffer(i.preflightCharts,0,0,o=>o);
 if(!proof||!proof.carrier||proof.parent!==scene||proof.role!=='Q'||!(proof.material instanceof ShaderMaterial)||
  proof.material.onBeforeRender!==Material.prototype.onBeforeRender||proof.geometry.getAttribute('position')?.count!==29334||!cold())return;
 const original=proof.material,source=original.uniforms;
 const raw={vertex:original.vertexShader,fragment:original.fragmentShader};
 const stages=await i.derive(raw);
 if(!stages||!cold())return;
 const gain={value:0},mode={value:0};
 const m=new ShaderMaterial().copy(Object.create(original,{uniforms:{value:{}}}));
 m.name=original.name;m.vertexShader=stages.vertex;m.fragmentShader=stages.fragment;
 m.uniforms={...source,streetStudyMode:mode,streetDistrictPresence:gain};
 m.customProgramCacheKey=()=>original.customProgramCacheKey()+'|EastDistrictArtV2';
 let keep=false,closed=false;
 try{
  const donor=new Mesh(proof.geometry,m);donor.layers.mask=proof.owner.layers.mask;
  const issued=r.compile(donor,camera,scene);
  const current=()=>(r.properties.get(m)as {currentProgram?:Native}).currentProgram,p=current();
  if(!p||issued.size!==1||!issued.has(m))return;
  const t=performance.now()+7000;
  while(!p.isReady()){
   if(!cold()||current()!==p||performance.now()>t)return;
   await new Promise(ok=>setTimeout(ok,20));
  }
  if(!cold()||current()!==p||g.getProgramParameter(p.program,g.LINK_STATUS)!==true)return;
  const a=g.getAttachedShaders(p.program);
  if(a?.length!==2)return;
  for(const [t,k] of [[g.VERTEX_SHADER,'vertex'],[g.FRAGMENT_SHADER,'fragment']]as const){
   const s=a.find(x=>g.getShaderParameter(x,g.SHADER_TYPE)===t),text=s&&g.getShaderSource(s);
   if(!text||!check(await hash(text),i.linkedPins[k])||!cold())return;
  }
  if(!g.getUniformLocation(p.program,'streetStudyMode')||!g.getUniformLocation(p.program,'streetDistrictPresence'))return;
  const version=m.version;
  const stable=()=>!closed&&!signal.aborted&&r.getContext()===g&&base.context===g&&!g.isContextLost()&&base.ready()&&current()===p&&p.isReady()&&
   original.vertexShader===raw.vertex&&original.fragmentShader===raw.fragment&&original.uniforms===source&&m.version===version&&
   m.vertexShader===stages.vertex&&m.fragmentShader===stages.fragment&&m.uniforms.streetStudyMode===mode&&m.uniforms.streetDistrictPresence===gain&&
   Object.keys(source).every(k=>source[k]===m.uniforms[k]);
  if(!cold()||!stable())return;
  keep=true;
  return {ready:stable,offer<T>(part:Offer,amount:number,doIt:(q:Offer|undefined)=>T):T{
   if(!stable()||part.role!=='Q'||part.parent!==scene||part.owner!==proof.owner||part.carrier!==proof.carrier||part.geometry!==proof.geometry||
    part.original!==proof.original||part.material!==original||part.source!==proof.source||
    !Number.isFinite(amount)||amount<=0||amount>1||source.eaArt?.value!==1||source.eaReveal?.value!==amount)return doIt(undefined);
   gain.value=amount;mode.value=2;m.uniformsNeedUpdate=true;
   try{return doIt({...part,material:m,valid:()=>part.valid()&&stable()});}
   finally{mode.value=0;gain.value=0;m.uniformsNeedUpdate=true;}
  },close(){if(!closed){closed=true;m.dispose();}}};
 }finally{if(!keep){closed=true;m.dispose();}}
}
