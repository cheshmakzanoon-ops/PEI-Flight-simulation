import {
 AddEquation,BufferAttribute,CustomBlending,DoubleSide,Mesh,MeshStandardMaterial,
 OneFactor,REVISION,ShaderLib,StaticDrawUsage,ZeroFactor,
 type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer
} from 'three';
import {westRoadShader} from './souris-west-asphalt.ts';
type Program={program:WebGLProgram;isReady:()=>boolean};
type Standard=Mesh<BufferGeometry,MeshStandardMaterial>;
type Request=Readonly<{
 mesh:Standard;scene:Scene;camera:PerspectiveCamera;renderer:WebGLRenderer;signal:AbortSignal;
 witnesses:Readonly<Record<'position'|'normal'|'color'|'roadSurface',string>>;
 matrix:readonly number[];materialKey:string;shaderWitness:readonly [string,string];authoredWitness:readonly [string,string];
 plan:Parameters<typeof westRoadShader>[2];present:()=>boolean;
 compoundFinish?:Readonly<{build:(v:string,f:string)=>Readonly<{vertex:string;fragment:string}>|undefined;
 checks:readonly [string,string]; name:string}>
}>;
const clauses=['position','normal','color','roadSurface'] as const;
const sameBytes=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const bytes=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const hash=async (a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),
 b=>b.toString(16).padStart(2,'0')).join('');
const shaShader=(v:string,f:string)=>Promise.all([hash(new TextEncoder().encode(v)),hash(new TextEncoder().encode(f))]);
const coverage=(m:MeshStandardMaterial)=>m.visible&&!m.transparent&&m.wireframe===false&&m.side===DoubleSide&&
 m.depthTest&&m.depthWrite&&m.alphaToCoverage&&m.polygonOffset&&
 m.polygonOffsetFactor===-2&&m.polygonOffsetUnits===-2&&m.blending===CustomBlending&&m.blendEquation===AddEquation&&
 m.blendSrc===OneFactor&&m.blendDst===ZeroFactor&&m.blendEquationAlpha===AddEquation&&m.blendSrcAlpha===ZeroFactor&&m.blendDstAlpha===OneFactor;
/** A diffuse material fork only. No extra plane, geometry, sorted render row,
 * texture, crossing paint, input, visibility or native execution here. */
export async function prepareWestRoad(o:Request){
 const {mesh,scene,camera,renderer:r,signal,plan}=o;
 const old=mesh.material,g=mesh.geometry,gl=r.getContext();
 if(REVISION!=='187'||!(old instanceof MeshStandardMaterial)||!(gl instanceof WebGL2RenderingContext)||
   !coverage(old)||g.index||Object.keys(g.attributes).length!==clauses.length||g.groups.length||
   g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length)return;
 const data=clauses.flatMap(name=>{
  const a=g.getAttribute(name),packed=name==='roadSurface';
  if(!(a instanceof BufferAttribute)||a.count!==8424||a.usage!==StaticDrawUsage||
    a.itemSize!==(packed?2:3)||a.normalized!==packed||!(a.array instanceof(packed?Int8Array:Float32Array)))return [];
  return [{name,a,ver:a.version,array:a.array,raw:bytes(a.array).slice()}];
 });
 if(data.length!==clauses.length)return;
 const road=data.find(x=>x.name==='roadSurface')?.array;
 if(!road||plan.roads.some(({rows:[lo,hi]})=>{
  if(lo<0||hi>8424||lo>=hi)return true;
  for(let i=lo;i<hi;i++)if(road[2*i+1]!==64)return true;
  return false;
 }))return;
 const parent=mesh.parent,version=old.version,hook=old.onBeforeCompile,key=old.customProgramCacheKey;
 const get=(m:MeshStandardMaterial)=>(r.properties.get(m) as {currentProgram?:Program}).currentProgram;
 const oldProgram=get(old);
 if(!oldProgram||!oldProgram.isReady()||!gl.isProgram(oldProgram.program)||
   !gl.getProgramParameter(oldProgram.program,gl.LINK_STATUS)||gl.getUniformLocation(oldProgram.program,'sourisWestAsphaltGain')!==null)return;
 const common=()=>!signal.aborted&&mesh.parent===parent&&mesh.visible&&mesh.geometry===g&&mesh.material===old&&!scene.overrideMaterial&&
  old.version===version&&coverage(old)&&old.onBeforeCompile===hook&&old.customProgramCacheKey===key&&key.call(old)===o.materialKey&&
  !g.index&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
  Object.keys(g.attributes).length===data.length&&data.every(x=>g.getAttribute(x.name)===x.a&&
   x.a.version===x.ver&&x.a.array===x.array)&&o.matrix.length===16&&mesh.matrixWorld.elements.every((v,i)=>Math.fround(v)===o.matrix[i])&&
  !gl.isContextLost()&&r.getContext()===gl&&r.getRenderTarget()===null&&get(old)===oldProgram;
 const exact=()=>common()&&o.present()&&data.every(x=>sameBytes(x.raw,bytes(x.array)));
 const hashes=await Promise.all(data.map(x=>hash(x.raw)));
 if(!exact()||hashes.some((s,i)=>s!==o.witnesses[data[i].name]))return;
 type Shader=Parameters<MeshStandardMaterial['onBeforeCompile']>[0];
 const probe={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}}as Shader;
 hook.call(old,probe,r);
 const draft=westRoadShader(probe.vertexShader,probe.fragmentShader,plan);
 if(!draft)return;
 const oldResult=await shaShader(probe.vertexShader,probe.fragmentShader),newResult=await shaShader(draft.vertex,draft.fragment);
 if(!exact()||oldResult.some((s,i)=>s!==o.shaderWitness[i])||newResult.some((s,i)=>s!==o.authoredWitness[i]))return;
 const trial=o.compoundFinish;
 const compiled=trial?trial.build(draft.vertex,draft.fragment):draft;
 if(!compiled)return;
 if(trial){
  const words=await shaShader(compiled.vertex,compiled.fragment);
  if(!exact()||words.some((s,i)=>s!==trial.checks[i]))return;
 }
 const art=old.clone(),gain={value:1},trialGain={value:1};
 let accepted=false,compileMatch=false;
 try{
  art.customProgramCacheKey=()=>o.materialKey+'|pei-souris-west-asphalt-v1'+(trial?'|'+trial.name:'');
  art.onBeforeCompile=(s,rr)=>{
   hook.call(old,s,rr);
   compileMatch=s.vertexShader===probe.vertexShader&&s.fragmentShader===probe.fragmentShader;
   if(!compileMatch)return;
   s.vertexShader=compiled.vertex;s.fragmentShader=compiled.fragment;s.uniforms.sourisWestAsphaltGain=gain;
   if(trial)s.uniforms.cohortPavedGain=trialGain;
  };
  const warm=new Mesh(g,art);warm.layers.mask=mesh.layers.mask;
  const sym=r.compile(warm,camera,scene),p=get(art);
  if(sym.size!==1||!sym.has(art)||!p||!compileMatch||!gl.isProgram(p.program))return;
  const end=performance.now()+7000;
  while(!p.isReady()){
   if(!common()||(trial&&!o.present())||get(art)!==p||performance.now()>=end)return;
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  if(!exact()||!compileMatch||get(art)!==p||!gl.getProgramParameter(p.program,gl.LINK_STATUS)||
     gl.getUniformLocation(p.program,'sourisWestAsphaltGain')===null||
     (trial&&gl.getUniformLocation(p.program,'cohortPavedGain')===null))return;
  let alive=true;
  accepted=true;
  return {geometry:g,material:art,arm:()=>alive&&exact(),current:()=>alive&&common()&&compileMatch&&get(art)===p,
   dispose(){if(!alive)return;alive=false;art.dispose();}};
 }finally{if(!accepted)art.dispose();}
}
