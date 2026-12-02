import {Group,Mesh,ShaderMaterial,DoubleSide,LessEqualDepth,NormalBlending,Object3D,REVISION}from 'three';
import type {Terrain}from '../../sim/terrain.ts';
import {olearyAtlasOwner,olearyNativeGrade,olearyGradeCenter,olearyDrawCenter}from '../oleary-railway/authority.ts';
import {olearyLinkPrograms}from '../oleary-railway/program-gate.ts';
import {ART}from './asset.generated.ts';
import {MATERIAL}from './material.generated.ts';
import {composeOlearySkin,ATTR,PART,FINISH,PROFILE,LIVE}from './skin.ts';
import {safe,sha,takeExactBytes,buildTwoExteriors,type PreparedGeometry}from './codec.ts';
import {drawTwoExteriors,type ArtDraw,type Context,type RoofChoice}from './sorted.ts';
import {optionalRoofChild} from './roof-finish/child.ts';
import {gainOnCurrentChase} from './roof-finish/world-room.ts';
import type {StandardExteriorSource}from './source.ts';
import type {Ready}from './lifecycle.ts';
const enc=new TextEncoder();
const packURL=new URL('./artwork.pack.gz',import.meta.url);
const core=(m:ShaderMaterial)=>m.visible&&!m.transparent&&m.side===DoubleSide&&m.colorWrite&&m.vertexColors&&m.depthTest&&m.depthWrite&&
 m.depthFunc===LessEqualDepth&&m.blending===NormalBlending&&m.opacity===1&&m.alphaTest===0&&!m.alphaToCoverage&&!m.polygonOffset&&
 !m.wireframe&&!m.stencilWrite&&!m.clipping&&!m.premultipliedAlpha&&m.glslVersion===null&&m.onBeforeCompile===ShaderMaterial.prototype.onBeforeCompile&&m.customProgramCacheKey===ShaderMaterial.prototype.customProgramCacheKey;
type Options={runtime:Context;source:StandardExteriorSource;terrain:Terrain;signal:AbortSignal;
 preparing:()=>boolean;liveScope:()=>boolean;peersAtDraw:()=>boolean;request?:typeof fetch;
 /** No canonical caller: the independent normal release and broader safe-room proof are still required. */
 roof?:Readonly<{admit:()=>boolean}>};
export async function prepareOlearyTwoExterior<F extends object>(o:Options):Promise<Ready<F>|undefined>{
 const {source,runtime:ctx,signal}=o,{renderer,scene,camera}=ctx;
 const {owner,stock}=source,old=owner.material;
 if(REVISION!=='187'||signal.aborted||!(old instanceof ShaderMaterial)||!core(old)||
  Object.keys(old.defines??{}).length||Object.keys(old.uniforms).length||
  !olearyAtlasOwner(source.atlas,source.tile)||source.wire.byteLength!==24668)return;
 const oldV=old.vertexShader,oldF=old.fragmentShader,oldGeneration=old.version,oldUniform=old.uniforms,defs=old.defines;
 const origin=owner.position.clone(),rotation=owner.quaternion.clone(),scale=owner.scale.clone();
 const center=olearyDrawCenter();
 const bounds=origin.x===center.x&&origin.y===0&&origin.z===center.z&&scene.visible&&scene.overrideMaterial===null;
 const CurrentOwner=()=>bounds&&scene.visible&&scene.overrideMaterial===null&&owner.parent===scene&&owner.visible&&
  owner.material===old&&owner.frustumCulled&&!owner.castShadow&&!owner.receiveShadow&&owner.layers.mask===1&&
  owner.matrixAutoUpdate&&owner.matrixWorldAutoUpdate&&owner.renderOrder===0&&owner.position.equals(origin)&&owner.quaternion.equals(rotation)&&owner.scale.equals(scale)&&
  owner.onBeforeRender===Object3D.prototype.onBeforeRender&&owner.onAfterRender===Object3D.prototype.onAfterRender&&safe(source.current)&&
  old.uniforms===oldUniform&&old.defines===defs&&!Object.keys(old.uniforms).length&&!Object.keys(old.defines??{}).length&&
  old.version===oldGeneration&&old.vertexShader===oldV&&old.fragmentShader===oldF&&core(old)&&safe(o.liveScope);
 const CurrentDispatch=()=>!signal.aborted&&safe(o.preparing)&&owner.geometry===stock&&CurrentOwner();
 const ground=source.ground(),mesh=ground?.fine,seams=ground?.seams;
 if(!mesh||!seams||mesh.parent!==scene||!CurrentDispatch())return;
 const groundValid=await olearyNativeGrade(mesh,olearyGradeCenter(o.terrain),seams);
 if(!groundValid||!CurrentDispatch())return;
 const groundLive=()=>{
  const now=source.ground();
  return now?.fine===mesh&&now.seams===seams&&mesh.parent===scene&&mesh.visible&&safe(groundValid);
 };
 const allow=()=>CurrentDispatch()&&safe(groundLive);
 if(!allow())return;
 let owned:PreparedGeometry|undefined,material:ShaderMaterial|undefined,success=false;
 try{
  const rows=[JSON.stringify(source.row108),JSON.stringify(source.row396)];
  if(rows.some(s=>!s||s.length>1400))return;
  const pin=await Promise.all([sha(new Uint8Array(source.wire)),sha(enc.encode(rows[0]!)),sha(enc.encode(rows[1]!)),sha(enc.encode(oldV)),sha(enc.encode(oldF))]);
  if(!allow()||pin[0]!=='288874f91b78271c99fc53fc1776cc540b0a6445f7486701d551dff01452c8b0'||
   pin[1]!=='74df64c617b964cb7a93ee7aa2d62646170c80cfcc4decc381506637b14b960c'||
   pin[2]!=='bddd8cd117bac7bd8c57be3cbf780cd22186e95f70e0b3c8125e36a3c4ebc7f1'||
   pin[3]!==ART.originalShader.v||pin[4]!==ART.originalShader.f)return;
  const r=await (o.request??fetch)(packURL,{signal});
  if(!allow()||r.status!==200||r.headers.has('content-range')||r.headers.has('content-encoding')||
    r.headers.get('content-length')!==String(ART.wireBytes)||
    (r.url&&r.url!==packURL.href)||r.redirected){
   void r.body?.cancel().catch(()=>{});return;
  }
  const buf=await takeExactBytes(r.body,ART.wireBytes);
  if(!buf||!allow())return;
  owned=await buildTwoExteriors(stock,buf,()=>safe(CurrentOwner)&&safe(groundLive));
  if(!owned||!allow()||!owned.stillOriginal())return;
  const s=composeOlearySkin(oldV,oldF);
  if(!s)return;
  const [vh,fh]=await Promise.all([sha(enc.encode(s.vertex)),sha(enc.encode(s.fragment))]);
  if(!allow()||vh!==MATERIAL.vertex||fh!==MATERIAL.fragment)return;
  material=old.clone();material.name='O’Leary • inboard timber and brick';
  material.vertexShader=s.vertex;material.fragmentShader=s.fragment;
  const gain={value:0},{finish,contact}=owned.tables;
  material.uniforms={[FINISH]:{value:finish},[PROFILE]:{value:contact},[LIVE]:gain};
  const instance=new Mesh(owned.geometry,material);instance.position.copy(origin);instance.quaternion.copy(rotation);instance.scale.copy(scale);
  const group=new Group().add(instance);
  const link=await olearyLinkPrograms(renderer,camera,scene,1,true,4400)(group,signal);
  if(!link||!allow()||!safe(link)||!owned.stillOriginal())return;
  const a=owned,m=material,gl=renderer.getContext(),version=m.version,uniforms=m.uniforms;
  const p=(renderer.properties.get(m) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
  if(!p||!gl.isProgram(p)||gl.getProgramParameter(p,gl.LINK_STATUS)!==true||[ATTR,PART,'position','uv','normal','color','topFlag','facadeStyle'].some(k=>gl.getAttribLocation(p,k)<0)||
   [FINISH,PROFILE,LIVE].some(k=>gl.getUniformLocation(p,k)===null))return;
  let dead=false,drawing=false;
  const live=()=>!dead&&safe(CurrentOwner)&&safe(groundLive)&&safe(link)&&renderer.getContext()===gl&&
   !gl.isContextLost()&&group.parent===null&&group.children.length===1&&instance.geometry===a.geometry&&instance.material===m&&
   m.vertexShader===s.vertex&&m.fragmentShader===s.fragment&&m.version===version&&core(m)&&m.uniforms===uniforms&&
   Object.keys(m.uniforms).length===3&&m.uniforms[LIVE]===gain&&m.uniforms[FINISH]?.value===finish&&m.uniforms[PROFILE]?.value===contact;
  if(!live())return;
  const original:ArtDraw={owned:a,material:m,gain,live};
  // Old A returns immediately, including on child 404, early Begin, or late link.
  const approval=o.roof;
  const roof=approval?optionalRoofChild<F,Omit<RoofChoice,'amount'>>(signal,()=>safe(approval.admit)):undefined;
  roof?.warm(()=>CurrentDispatch()&&safe(live),async (own,ready)=>{
   const leaf=await import('./roof-finish/prepare-roof.ts');
   if(!ready())return;
   return leaf.prepareRoofFinish(ctx,original,own,ready);
  });
  success=true;
  const retire=()=>{roof?.close();try{a.dispose();}finally{m.dispose();}};
  return {alive:live,...(roof?{reserveChild:roof.reserve}:{}),draw(f,paint){
   if(drawing||!safe(live)){paint();return false;}
   drawing=true;
   try{
    const draw:ArtDraw=roof?{...original,roof:()=>{
     const amount=gainOnCurrentChase(camera);
     if(amount<=0)return;
     const slot=roof.forDraw(f);
     if(slot)return {...slot,amount};
    }}:original;
    return drawTwoExteriors(ctx,owner,old,draw,o.peersAtDraw,paint);
   }finally{drawing=false;if(dead)retire();}
  },dispose(){if(dead)return;dead=true;if(!drawing)retire();}};
 }catch{return;}
 finally{if(!success){owned?.dispose();material?.dispose();}}
}
