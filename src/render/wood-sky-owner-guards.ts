/**
 * Read-only ordinary opaque queue predicate for a narrow Woods sky underlay.
 * Having an ancestor with renderOrder does not replace observed sorted order.
 */
import * as T from 'three';
export type SkyRow=Readonly<{object:T.Object3D;geometry:T.BufferGeometry|null;material:T.Material;group:unknown}>;
export type ExpectedSky=Readonly<{object:T.Mesh;geometry:T.BufferGeometry;material:T.Material}>;
export type SkyQueue=Readonly<{opaque:readonly SkyRow[];transmissive:readonly unknown[];transparent:readonly SkyRow[]}>;
export type ExpectedOwners={sky:ExpectedSky;underlay:ExpectedSky;curtain:ExpectedSky;ground:ExpectedSky;water:ExpectedSky};
const same=(a:SkyRow|undefined,b:ExpectedSky)=>!!a&&a.object===b.object&&a.geometry===b.geometry&&a.material===b.material&&a.group===null;
export function opaqueSameDepth(m:T.Material){
 return !m.transparent&&m.colorWrite&&m.depthTest&&m.depthWrite&&m.opacity===1&&!m.stencilWrite&&
  (m.depthFunc===T.LessEqualDepth||m.depthFunc===T.LessDepth)&&
  (m.blending===T.NoBlending||m.blending===T.NormalBlending||
   (m.blending===T.CustomBlending&&m.blendEquation===T.AddEquation&&m.blendSrc===T.OneFactor&&m.blendDst===T.ZeroFactor&&
    m.blendEquationAlpha===T.AddEquation&&m.blendSrcAlpha===T.ZeroFactor&&m.blendDstAlpha===T.OneFactor));
}
export function woodSkyQueue(queue:SkyQueue,o:ExpectedOwners,transparentDisjoint:(row:SkyRow)=>boolean=()=>false){
 if(queue.transmissive.length||queue.transparent.length>128||!queue.transparent.every(transparentDisjoint)||queue.opaque.length>1024||!same(queue.opaque[0],o.sky)||!same(queue.opaque[1],o.underlay))return false;
 const shade=o.underlay.material,sky=o.sky.material;
 if(o.underlay.object.renderOrder!==-9||o.sky.object.renderOrder!==-10||
    shade.depthTest||shade.depthWrite||shade.transparent||shade.opacity!==1||!shade.colorWrite||
    shade.stencilWrite||shade.alphaToCoverage||shade.blending!==T.NoBlending||
    sky.depthTest||sky.depthWrite||sky.transparent||sky.opacity!==1||!sky.colorWrite||sky.alphaToCoverage||sky.stencilWrite||!(sky.blending===T.NoBlending||sky.blending===T.NormalBlending))
  return false;
 let land=0,bank=0,ocean=0;
 for(let i=2;i<queue.opaque.length;i++){
  const row=queue.opaque[i];if(!row.geometry)return false;
  if(row.object===o.underlay.object||row.object===o.sky.object||!opaqueSameDepth(row.material))return false;
  if(row.object===o.curtain.object){if(!same(row,o.curtain))return false;bank++;}
  if(row.object===o.ground.object){if(!same(row,o.ground))return false;land++;}
  if(row.object===o.water.object){if(!same(row,o.water))return false;ocean++;}
 }
 return land===1&&bank===1&&ocean===1;
}
export function woodContextAllows(r:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera){
 const g=r.getContext(),attr=g.getContextAttributes();
 const vp=r.getViewport(new T.Vector4()),size=r.getSize(new T.Vector2()),native=r.getCurrentViewport(new T.Vector4());
 const precision=g.getShaderPrecisionFormat(g.VERTEX_SHADER,g.HIGH_FLOAT);
 return T.REVISION==='187'&&!g.isContextLost()&&!!attr?.antialias&&!!attr?.depth&&!attr.stencil&&
  r.getRenderTarget()===null&&!r.xr.isPresenting&&r.autoClear&&r.autoClearDepth&&r.autoClearColor&&r.sortObjects&&
  r.capabilities.precision==='highp'&&r.capabilities.logarithmicDepthBuffer&&!r.capabilities.reversedDepthBuffer&&!camera.reversedDepth&&!scene.overrideMaterial&&!r.getScissorTest()&&!r.localClippingEnabled&&
  r.clippingPlanes.length===0&&r.getPixelRatio()===1&&r.domElement.width===1200&&r.domElement.height===760&&
  !!precision&&precision.precision>=23&&precision.rangeMin>=126&&
  native.x===0&&native.y===0&&native.z===1200&&native.w===760&&camera.zoom===1&&camera.fov===53&&camera.near===.08&&camera.far===350000&&
  !camera.view&&camera.layers.mask===1&&vp.x===0&&vp.y===0&&vp.z===size.x&&vp.w===size.y;
}
