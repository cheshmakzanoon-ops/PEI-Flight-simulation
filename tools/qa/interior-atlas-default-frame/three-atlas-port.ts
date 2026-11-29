import {
 Camera, Color, DepthFormat, DepthTexture, NearestFilter, NoColorSpace,
 Scene, UnsignedIntType, Vector4, WebGLRenderer, WebGLRenderTarget
} from 'three';
import type {AtlasPort} from './atlas-publish.ts';

/** No targets are exported to the simulator. This type exists so a detached
 * province-app experiment can reuse the actual Three.js attachment semantics.
 * Does not pretend to roll back lazy driver resources/program compilation.
 */
export function makePrivateAttachment(size:number){
 if(!Number.isSafeInteger(size)||size<8||size>2048)throw RangeError('atlas size');
 const target=new WebGLRenderTarget(size,size,{
  minFilter:NearestFilter,magFilter:NearestFilter,generateMipmaps:false,
  depthBuffer:true,stencilBuffer:false,samples:0,
 });
 target.texture.colorSpace=NoColorSpace;
 const depth=new DepthTexture(size,size,UnsignedIntType);
 depth.format=DepthFormat;depth.minFilter=depth.magFilter=NearestFilter;
 target.depthTexture=depth;
 return target;
}

type Renderer=Pick<WebGLRenderer,
  'getContext'|'xr'|'shadowMap'|'localClippingEnabled'|'clippingPlanes'|
  'getRenderTarget'|'getActiveCubeFace'|'getActiveMipmapLevel'|'setRenderTarget'|
  'getPixelRatio'|'getViewport'|'getCurrentViewport'|'getScissor'|'getScissorTest'|'setViewport'|'setScissor'|'setScissorTest'|
  'getClearColor'|'getClearAlpha'|'setClearColor'|'autoClear'|'clear'|'render'>;

export function privateAtlasPort(renderer:Renderer):AtlasPort<WebGLRenderTarget>{
 function eligible(){
  return renderer.getRenderTarget()===null&&renderer.getActiveCubeFace()===0&&renderer.getActiveMipmapLevel()===0&&!renderer.getContext().isContextLost()&&
   !renderer.xr.enabled&&!renderer.xr.isPresenting&&!renderer.shadowMap.enabled&&
   !renderer.localClippingEnabled&&renderer.clippingPlanes.length===0;
 }
 return {eligible,dispose:atlas=>atlas.dispose(),capture(atlas,draw){
  if(!eligible()||atlas.samples!==0||atlas.stencilBuffer||!atlas.depthBuffer||!atlas.depthTexture)return false;
  const gl=renderer.getContext(),ratio=renderer.getPixelRatio();
  const oldViewport=renderer.getViewport(new Vector4()),oldScissor=renderer.getScissor(new Vector4());
  const physical=(k:number)=>new Vector4().fromArray(gl.getParameter(k) as ArrayLike<number>);
  const oldPhysicalViewport=physical(gl.VIEWPORT),oldPhysicalScissor=physical(gl.SCISSOR_BOX);
  const oldScissorTest=renderer.getScissorTest(),oldAuto=renderer.autoClear,oldFace=renderer.getActiveCubeFace();
  const oldLevel=renderer.getActiveMipmapLevel(),oldColor=renderer.getClearColor(new Color()).clone(),oldAlpha=renderer.getClearAlpha();
  const viewportRound=oldViewport.clone().multiplyScalar(ratio).round();
  const viewportFloor=oldViewport.clone().multiplyScalar(ratio).floor();
  const scissorRound=oldScissor.clone().multiplyScalar(ratio).round();
  const scissorFloor=oldScissor.clone().multiplyScalar(ratio).floor();
  const usesViewportRound=!oldPhysicalViewport.equals(viewportFloor);
  const usesScissorRound=!oldPhysicalScissor.equals(scissorFloor);
  if(!oldPhysicalViewport.equals(renderer.getCurrentViewport(new Vector4()))||
    usesViewportRound&&!oldPhysicalViewport.equals(viewportRound)||
    usesScissorRound&&!oldPhysicalScissor.equals(scissorRound)||
    gl.isEnabled(gl.SCISSOR_TEST)!==oldScissorTest)return false;
  let intact=false;
  try{
   renderer.setRenderTarget(atlas);
   renderer.autoClear=false;
   renderer.setClearColor(0x000000,0);
   renderer.clear(true,true,false);
   draw();
   intact=renderer.getRenderTarget()===atlas&&renderer.getActiveCubeFace()===0&&renderer.getActiveMipmapLevel()===0&&
    !gl.isContextLost()&&physical(gl.VIEWPORT).equals(atlas.viewport)&&
    physical(gl.SCISSOR_BOX).equals(atlas.scissor)&&gl.isEnabled(gl.SCISSOR_TEST)===atlas.scissorTest&&
    renderer.getViewport(new Vector4()).equals(oldViewport)&&
    renderer.getScissor(new Vector4()).equals(oldScissor)&&renderer.getScissorTest()===oldScissorTest;
  }finally{
   renderer.autoClear=oldAuto;
   // First restore logical state; then rebind the real framebuffer so its
   // floor-based mode is applied. Only reissue a setter when the original
   // native rectangle followed the setter's round-based mode.
   if(!renderer.getViewport(new Vector4()).equals(oldViewport))renderer.setViewport(oldViewport);
   if(!renderer.getScissor(new Vector4()).equals(oldScissor))renderer.setScissor(oldScissor);
   if(renderer.getScissorTest()!==oldScissorTest)renderer.setScissorTest(oldScissorTest);
   renderer.setRenderTarget(null,oldFace,oldLevel);
   if(usesViewportRound)renderer.setViewport(oldViewport);
   if(usesScissorRound)renderer.setScissor(oldScissor);
   renderer.setClearColor(oldColor,oldAlpha);
  }
  return intact&&eligible()&&physical(gl.VIEWPORT).equals(oldPhysicalViewport)&&
   physical(gl.SCISSOR_BOX).equals(oldPhysicalScissor)&&gl.isEnabled(gl.SCISSOR_TEST)===oldScissorTest;
 }};
}

export const drawDetached=(r:Renderer,scene:Scene,camera:Camera)=>()=>{
 if(scene.background!==null||scene.overrideMaterial!==null)throw TypeError('foreign donor scene');
 r.render(scene,camera);
};
