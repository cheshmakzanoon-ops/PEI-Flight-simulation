import {BufferAttribute,DoubleSide,LessEqualDepth,Material,Matrix3,Mesh,MeshBasicMaterial,REVISION,ShaderMaterial,
 type BufferGeometry,type PerspectiveCamera,type Scene,type WebGLRenderer}from'three';
import {keepExactOuterFaces}from'./preserve-outer.ts';
import {finiteMat3s,makeCleanIntactStages}from'./clean-intact-stages.ts';
import {WALLS}from'./shape.generated.ts';
import {TRAY_BANKS}from'./tray-pins.ts';
import {CLEAN_PINS}from'./product-linked-pins.ts';
import {SOURCE}from'./source-pins.ts';
import type{Offer}from'./sorted-east.ts';
import{exactCameraBacking}from'./backing.ts';
export type ActorMesh=Mesh<BufferGeometry,ShaderMaterial>;
type Input=Readonly<{renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;
 owner:ActorMesh;exists:()=>boolean;dispatch:()=>boolean;room:()=>boolean;signal:AbortSignal;}>;
type Program={program:WebGLProgram;isReady:()=>boolean};
export type ProgramName=keyof typeof CLEAN_PINS;
const hashText=async (text:string)=>{
 const b=new TextEncoder().encode(text),d=new Uint8Array(await crypto.subtle.digest('SHA-256',b));
 return {bytes:b.byteLength,sha:Array.from(d,x=>x.toString(16).padStart(2,'0')).join('')};
};
async function attached(g:WebGL2RenderingContext,p:WebGLProgram,key:ProgramName){
 if(!g.isProgram(p)||g.getProgramParameter(p,g.LINK_STATUS)!==true)return false;
 const a=g.getAttachedShaders(p);if(a?.length!==2)return false;
 const text=[g.VERTEX_SHADER,g.FRAGMENT_SHADER].map(t=>{
  const v=a.find(s=>g.getShaderParameter(s,g.SHADER_TYPE)===t);
  return v&&g.getShaderSource(v);
 });
 if(!text.every(s=>typeof s==='string'))return false;
 const out=await Promise.all(text.map(s=>hashText(s as string)));
 return out.every((s,j)=>s.sha===CLEAN_PINS[key][j].sha&&s.bytes===CLEAN_PINS[key][j].bytes);
}
const byteSha=async(a:ArrayBufferView)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
 new Uint8Array(a.buffer,a.byteOffset,a.byteLength).slice())),x=>x.toString(16).padStart(2,'0')).join('');
export async function prepareCleanEastFaces(i:Input){
 const {renderer:r,scene,camera,owner,signal}=i,g=r.getContext(),source=owner.geometry,stock=owner.material;
 if(REVISION!=='187'||!(g instanceof WebGL2RenderingContext)||owner.parent!==scene)return;
 const get=(m:Material)=>(r.properties.get(m)as {currentProgram?:Program}).currentProgram;
 const old=get(stock),uniforms=stock.uniforms,vs=stock.vertexShader,fs=stock.fragmentShader,ver=stock.version,key=stock.customProgramCacheKey,hook=stock.onBeforeCompile;
 const linked=(p:Program|undefined)=>!!p&&p.isReady()&&g.isProgram(p.program)&&g.getProgramParameter(p.program,g.LINK_STATUS)===true;
 const admitted=()=>!signal.aborted&&r.getContext()===g&&!g.isContextLost()&&i.room()&&i.exists()&&owner.geometry===source&&
  owner.material===stock&&stock.uniforms===uniforms&&stock.vertexShader===vs&&stock.fragmentShader===fs&&stock.version===ver&&
  stock.customProgramCacheKey===key&&stock.onBeforeCompile===hook&&stock.onBeforeRender===Material.prototype.onBeforeRender&&
  stock.visible&&stock.vertexColors&&stock.side===DoubleSide&&stock.depthTest&&stock.depthWrite&&stock.depthFunc===LessEqualDepth&&stock.colorWrite&&
  !stock.transparent&&!stock.lights&&stock.opacity===1&&stock.alphaTest===0&&!stock.alphaToCoverage&&!stock.alphaHash&&!stock.polygonOffset&&
  !stock.stencilWrite&&!stock.wireframe&&!stock.clippingPlanes&&linked(old)&&get(stock)===old&&
  owner.matrixWorld.elements.map(Math.fround).every((x,j)=>x===SOURCE.qMatrix[j]);
 const draft=()=>admitted()&&i.dispatch();
 if(!old||!draft()||!await attached(g,old.program,'stock')||!draft())return;
 const jaw=await keepExactOuterFaces(source),art=jaw.g;
 let carrier:Mesh<BufferGeometry,MeshBasicMaterial>|undefined,closed=false,kept=false;
 const mats:ShaderMaterial[]=[],p:Partial<Record<ProgramName,Program>>={stock:old};
 const sources:{m:ShaderMaterial,v:string,f:string,version:number,linked:Program}[]=[];
 const controls={eaArt:{value:0},eaReveal:{value:0},eaInverse:{value:[new Matrix3(),new Matrix3(),new Matrix3()]}};
 const members=Object.keys(TRAY_BANKS)as(keyof typeof TRAY_BANKS)[];
 const attrs=members.map(k=>art.getAttribute(k) as BufferAttribute),versions=attrs.map(q=>q.version),arrays=attrs.map(q=>q.array);
 const noTailDrift=()=>jaw.sourceCurrent()&&art.index===null&&art.indirect===null&&art.groups.length===0&&
 art.drawRange.start===0&&art.drawRange.count===Infinity&&Object.keys(art.attributes).length===members.length&&
 !Object.keys(art.morphAttributes).length&&members.every((k,j)=>art.getAttribute(k)===attrs[j]&&attrs[j].version===versions[j]&&attrs[j].array===arrays[j]);
 try{
  if(!(await Promise.all(members.map((k,j)=>byteSha(attrs[j].array).then(h=>h===TRAY_BANKS[k].allSha)))).every(Boolean)||!noTailDrift()||!draft())return;
  for(const name of ['candidate']as const){
   const text=await makeCleanIntactStages(vs,fs,WALLS);
   if(!text||!draft())return;
   const m=new ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}})as ShaderMaterial);
   m.name=stock.name;m.vertexShader=text.vertex;m.fragmentShader=text.fragment;
   m.uniforms={...uniforms,...controls};
   m.customProgramCacheKey=()=>stock.customProgramCacheKey()+'|KensingtonEastFacadesV2';
   mats.push(m);
   const mesh=new Mesh(art,m);mesh.layers.mask=owner.layers.mask;
   const issued=r.compile(mesh,camera,scene),l=get(m),deadline=performance.now()+7000;
   if(!l||issued.size!==1||!issued.has(m))return;
   while(!l.isReady()){
    if(!draft()||get(m)!==l||performance.now()>=deadline)return;
    await new Promise(ok=>setTimeout(ok,20));
   }
   if(!draft()||!await attached(g,l.program,name)||!draft())return;
   if(name==='candidate'&&(g.getUniformLocation(l.program,'eaArt')===null||g.getUniformLocation(l.program,'eaReveal')===null||g.getAttribLocation(l.program,'eastLook')<0||
    [0,1,2].some(i=>g.getUniformLocation(l.program,'eaInverse['+i+']')===null)))return;
   p[name]=l;sources.push({m,v:text.vertex,f:text.fragment,version:m.version,linked:l});
  }
  if(!p.candidate||!draft()||!noTailDrift())return;
  const ready=()=>!closed&&admitted()&&noTailDrift()&&sources.length===1&&sources.every(({m,v,f,version,linked:l})=>
    get(m)===l&&linked(l)&&v===m.vertexShader&&f===m.fragmentShader&&m.version===version&&
    m.uniforms.eaArt===controls.eaArt&&m.uniforms.eaReveal===controls.eaReveal&&m.uniforms.eaInverse===controls.eaInverse&&Object.keys(uniforms).every(k=>m.uniforms[k]===uniforms[k]));
  if(!ready())return;
  const dummy=new Mesh(art,new MeshBasicMaterial({visible:false}));
  dummy.visible=false;dummy.frustumCulled=false;dummy.layers.mask=owner.layers.mask;scene.add(dummy);carrier=dummy;
  kept=true;
  return {ready,owner,source,context:g,charts:(P:readonly number[],V:readonly number[])=>{
    const a=finiteMat3s(P,V,SOURCE.qMatrix,WALLS,1200,760);
    return a&&exactCameraBacking(attrs[members.indexOf('position')].array as Float32Array,P,V,a)?a:undefined;
   },
   native:(n:ProgramName)=>p[n]?.program,
   withOffer<T>(charts:readonly(readonly number[])[]|undefined,mode:0|1,reveal:number,doIt:(q:Offer|undefined)=>T):T{
    if(!ready()||!charts||charts.length!==3||!Number.isFinite(reveal)||reveal<0||reveal>1)return doIt(undefined);
    const mat=mats[0];
    controls.eaArt.value=mode;controls.eaReveal.value=reveal;
    for(let i=0;i<3;i++)controls.eaInverse.value[i].fromArray(charts[i]);
    mat.uniformsNeedUpdate=true;
    try{return doIt({role:'Q',owner,parent:scene,source,original:stock,geometry:art,material:mat,
      carrier:dummy,valid:ready,armed:()=>!dummy.visible});}
    finally{controls.eaArt.value=controls.eaReveal.value=0;mat.uniformsNeedUpdate=true;}
   },
   close(){if(closed)return;closed=true;dummy.removeFromParent();dummy.material.dispose();for(const x of mats)x.dispose();art.dispose();}};
 }finally{if(!kept){if(carrier){carrier.removeFromParent();carrier.material.dispose();}for(const x of mats)x.dispose();art.dispose();}}
}
export type Prepared=NonNullable<Awaited<ReturnType<typeof prepareCleanEastFaces>>>;
