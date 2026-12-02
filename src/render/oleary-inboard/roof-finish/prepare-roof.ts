/** One detached material/program only. Never add an actor or allocate geometry, attributes, or textures. */
import {DataTexture,Group,Mesh,ShaderMaterial,REVISION} from 'three';
import {safe,sha} from '../codec.ts';
import {ATTR,PART,FINISH,PROFILE,LIVE} from '../skin.ts';
import {olearyLinkPrograms} from '../../oleary-railway/program-gate.ts';
import {ART} from '../asset.generated.ts';
import type {ArtDraw,Context,RoofChoice} from '../sorted.ts';
import {B,signed} from './roof-source.generated.ts';
const morph=['position','normal','color','uv','topFlag','facadeStyle',ATTR,PART] as const;
type Stage={vertex:string;fragment:string};
type G=Readonly<{bytes:number;sha256:string}>;
type StagePin=Readonly<{vertex:G;fragment:G}>;
const text=new TextEncoder();
const verify=async (v:Stage,p:StagePin)=>(await Promise.all((['vertex','fragment']as const).map(async n=>{
 const w=text.encode(v[n]);return w.byteLength===p[n].bytes&&await sha(w)===p[n].sha256;
}))).every(Boolean);
const values=(m:ShaderMaterial)=>[m.visible,m.transparent,m.depthTest,m.depthWrite,m.depthFunc,m.colorWrite,m.side,m.blending,
 m.vertexColors,m.alphaTest,m.alphaHash,m.alphaToCoverage,m.opacity,m.precision,m.fog,m.lights,m.toneMapped,m.stencilWrite,
 m.premultipliedAlpha,m.clipping,m.clipIntersection,m.clippingPlanes,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,
 m.blendEquation,m.blendSrc,m.blendDst,m.blendEquationAlpha,m.blendSrcAlpha,m.blendDstAlpha,m.blendAlpha,m.wireframe,m.forceSinglePass,
 m.glslVersion,m.onBeforeCompile];
const same=(a:unknown[],b:unknown[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
type Native={program:WebGLProgram;isReady:()=>boolean};
type Bound=Omit<RoofChoice,'amount'>;
export async function prepareRoofFinish(ctx:Context,art:ArtDraw,signal:AbortSignal,warm:()=>boolean){
 const {renderer:r,scene,camera}=ctx,{owned,material:a}=art;
 if(REVISION!=='187'||signal.aborted||typeof WebGL2RenderingContext==='undefined'||!safe(warm)||!safe(art.live))return;
 const gl=r.getContext(),pins=a.uniforms,original=values(a);
 if(!(gl instanceof WebGL2RenderingContext)||gl.isContextLost()||r.getRenderTarget()!==null||a.name!==signed.name||
  Object.keys(pins).length!==3||pins[LIVE]!==art.gain||art.gain.value!==0||Object.hasOwn(pins,signed.gain))return;
 const f=pins[FINISH]?.value,b=pins[PROFILE]?.value;
 if(!(f instanceof DataTexture)||!(b instanceof DataTexture)||f===b||f!==owned.tables.finish||b!==owned.tables.contact)return;
 const af=pins[FINISH],ab=pins[PROFILE],fs=f.source,bs=b.source,fv=f.version,bv=b.version;
 const vs=a.vertexShader,frag=a.fragmentShader,v=a.version,defines=a.defines;
 const g=owned.geometry,e=g.index,attr=morph.map(k=>g.getAttribute(k));
 if(!e||!(e.array instanceof Uint16Array)||e.normalized||e.count!==ART.combinedIndexed||
   attr.some((z,i)=>!z||z.count!==ART.new||z.normalized||g.getAttribute(morph[i]!)!==z)||
   Object.keys(g.attributes).length!==8||!safe(()=>owned.ready()))return;
 const get=(m:ShaderMaterial)=>(r.properties.get(m)as {currentProgram?:Native}).currentProgram;
 const initial=get(a);
 if(!initial?.isReady()||!gl.isProgram(initial.program))return;
 const spine=()=>!signal.aborted&&r.getContext()===gl&&!gl.isContextLost()&&r.getRenderTarget()===null&&
   owned.geometry===g&&g.index===e&&morph.every((k,i)=>g.getAttribute(k)===attr[i])&&
   get(a)===initial&&a.version===v&&a.name===signed.name&&a.vertexShader===vs&&a.fragmentShader===frag&&
   a.uniforms===pins&&a.defines===defines&&Object.keys(pins).length===3&&pins[FINISH]===af&&pins[PROFILE]===ab&&pins[LIVE]===art.gain&&
   af?.value===f&&ab?.value===b&&f.source===fs&&b.source===bs&&f.version===fv&&b.version===bv&&same(original,values(a));
 const waiting=()=>safe(spine)&&safe(warm)&&safe(art.live)&&art.gain.value===0;
 const attached=(p:Native)=>{
  if(!p.isReady()||!gl.isProgram(p.program)||gl.getProgramParameter(p.program,gl.LINK_STATUS)!==true)return;
  const xs=gl.getAttachedShaders(p.program);if(!xs||xs.length!==2)return;
  const at=(t:number)=>xs.filter(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===t);
  const x=at(gl.VERTEX_SHADER),y=at(gl.FRAGMENT_SHADER);
  if(x.length!==1||y.length!==1)return;
  const vertex=gl.getShaderSource(x[0]!),fragment=gl.getShaderSource(y[0]!);
  if(typeof vertex==='string'&&typeof fragment==='string')return {vertex,fragment};
 };
 const physicalA=attached(initial);
 if(!physicalA||!waiting()||!(await Promise.all([verify({vertex:vs,fragment:frag},signed.A.raw),
   verify(physicalA,signed.A.attached),verify(B,signed.B.raw)])).every(Boolean)||!waiting())return;
 // Avoid ShaderMaterial.clone's uniform / Texture cloning entirely.
 const m=new ShaderMaterial().copy(Object.create(a,{uniforms:{value:{}}})as ShaderMaterial);
 const gain={value:0},materialUniforms:ShaderMaterial["uniforms"]={...pins,[signed.gain]:gain};
 m.name=signed.name;m.uniforms=materialUniforms;m.vertexShader=B.vertex;m.fragmentShader=B.fragment;
 const leaf=new Mesh(g,m);leaf.layers.mask=camera.layers.mask;
 const group=new Group().add(leaf);let kept=false,closed=false;
 const close=()=>{if(!closed){closed=true;m.dispose();}}; // B cannot dispose shared G/R/A or any geometry/texture.
 try{
  if(!waiting()||!same(original,values(m)))return;
  // The existing A program authority already rechecks the light roster.
  // Avoid a second per-frame scene traversal for this material-only sibling.
  const link=await olearyLinkPrograms(r,camera,scene,1,false,3800)(group,signal);
  if(!link||!safe(link)||!waiting())return;
  const now=get(m);if(!now?.program||now.program===initial.program)return;
  const physicalB=attached(now);
  if(!physicalB||!await verify(physicalB,signed.B.attached)||!waiting()||!safe(link)||
     morph.some(x=>gl.getAttribLocation(now.program,x)<0)||gl.getUniformLocation(now.program,signed.gain)===null)return;
  let activeGain=0;const samplers=new Set<string>();
  for(let i=0,n=Number(gl.getProgramParameter(now.program,gl.ACTIVE_UNIFORMS));i<n;i++){
   const x=gl.getActiveUniform(now.program,i);
   if(!x)return;
   if(x.name===signed.gain){if(x.type!==gl.FLOAT||x.size!==1)return;activeGain++;}
   if(x.type===gl.SAMPLER_2D)samplers.add(x.name);
  }
  if(activeGain!==1||samplers.size!==2||!samplers.has(FINISH)||!samplers.has(PROFILE))return;
  const vv=m.version,dm=m.defines;
  const alive=()=>!closed&&safe(spine)&&safe(link)&&get(m)===now&&gl.isProgram(now.program)&&m.version===vv&&m.name===signed.name&&
   m.defines===dm&&m.vertexShader===B.vertex&&m.fragmentShader===B.fragment&&same(original,values(m))&&
   m.uniforms===materialUniforms&&Object.keys(materialUniforms).length===4&&materialUniforms[signed.gain]===gain&&
   materialUniforms[FINISH]===af&&materialUniforms[PROFILE]===ab&&materialUniforms[LIVE]===art.gain&&
   group.parent===null&&leaf.geometry===g&&leaf.material===m;
  if(!waiting()||!alive()||gain.value!==0)return;
  kept=true;const value:Bound=Object.freeze({material:m,gain});
  return Object.freeze({alive,dispose:close,value});
 }finally{if(!kept)close();}
}
