import * as T from 'three';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import {prepareSeacowTill,type SeacowOwner} from './seacow-clay-receiver.ts';
import {scopedMaterialDraw} from './material-draw-scope.ts';

type Mesh=T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
/** One exact source owner, one cold program. No persistent scene attachment
 * or new geometry, and no light-roster traversal after warm-up: this pinned
 * ShaderMaterial consumes stock custom uniforms, not Three scene lights.
 */
export async function warmSeacowClay(
 renderer:T.WebGLRenderer, scene:T.Scene, camera:T.PerspectiveCamera,
 resolve:()=>Mesh|undefined, pin:SeacowOwner, signal:AbortSignal,
 allowedToWarm:()=>boolean, ownsEpoch:()=>boolean,
){
 const mesh=resolve();
 if(!mesh||!allowedToWarm()||!ownsEpoch()||signal.aborted||mesh.material.lights!==false)return;
 const scope=await prepareSeacowTill(mesh,pin);
 if(!scope)return;
 let retained=false;
 try{
  if(!allowedToWarm()||!ownsEpoch()||signal.aborted||resolve()!==mesh)return;
  const [paint]=scope.materials;
  if(paint.lights!==false||paint.transparent||scope.stock.transparent)return;
  const proxy=new T.Group(); proxy.add(new T.Mesh(scope.base,paint));
  const link=await olearyLinkPrograms(renderer,camera,scene,1,false,4000)(proxy,signal);
  if(!link?.()||signal.aborted||!allowedToWarm()||!ownsEpoch()||resolve()!==mesh||!scope.remainsStock())return;
  const gl=renderer.getContext();
  const stock=scope.stock, uniforms=stock.uniforms, uniformKeys=Object.keys(uniforms),
   uniformRefs=uniformKeys.map(k=>uniforms[k]), defines=stock.defines, defineKeys=Object.keys(defines),
   defineValues=defineKeys.map(k=>defines[k]), version=stock.version,
   compile=stock.onBeforeCompile, programKey=stock.customProgramCacheKey;
  const nativeState=()=>stock.opacity===1&&stock.depthTest&&stock.depthWrite&&stock.colorWrite&&
   !stock.polygonOffset&&!stock.alphaHash&&!stock.alphaToCoverage&&!stock.alphaTest&&!stock.stencilWrite&&
   !stock.clippingPlanes?.length&&!stock.clipping&&stock.side===T.DoubleSide&&stock.depthFunc===T.LessEqualDepth&&
   stock.blending===T.NormalBlending&&stock.version===version&&stock.onBeforeCompile===compile&&stock.customProgramCacheKey===programKey&&
   stock.uniforms===uniforms&&uniformKeys.every((k,i)=>uniforms[k]===uniformRefs[i]&&paint.uniforms[k]===uniformRefs[i])&&
   stock.defines===defines&&Object.keys(defines).length===defineKeys.length&&defineKeys.every((k,i)=>defines[k]===defineValues[i]);
  let disposed=false;
  const ownerValid=()=>!disposed&&!signal.aborted&&ownsEpoch()&&resolve()===mesh&&mesh.parent===scene&&
   scope.remainsStock()&&nativeState()&&!paint.lights&&!scope.stock.lights&&!paint.transparent&&!scope.stock.transparent;
  const valid=()=>ownerValid()&&!gl.isContextLost()&&renderer.getContext()===gl&&renderer.getRenderTarget()===null&&
   !renderer.xr.isPresenting&&!scene.overrideMaterial&&camera.fov===53&&camera.zoom===1&&link();
  const draw=(submit:()=>void)=>scopedMaterialDraw(renderer,submit,mesh,paint,
   args=>args[2]===scope.base&&args[3]===scope.stock&&args[5]==null&&ownerValid(),
   valid,args=>args[0]===camera&&args[1]===scene&&renderer.getRenderTarget()===null&&
    !renderer.xr.isPresenting&&!gl.isContextLost());
  retained=true;
  return {receiver:mesh,chosenMaterial:paint,valid,draw,dispose(){
   if(!disposed){disposed=true;scope.dispose();}
  }};
 }finally{if(!retained)scope.dispose();}
}
