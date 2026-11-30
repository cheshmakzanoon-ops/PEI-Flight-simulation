import {BufferGeometry,Material,Mesh,Scene,type Camera,type WebGLRenderer} from 'three';
import type {prepareRoadVariants} from './road-variants.ts';
type Road=NonNullable<Awaited<ReturnType<typeof prepareRoadVariants>>>;
type Ground=Readonly<{neutral:BufferGeometry;seated:BufferGeometry;still:()=>boolean;dispose:()=>void}>;
type Offer=Readonly<{mesh:Mesh<BufferGeometry,Material>;resident:()=>boolean}>;
type Arming=Readonly<{road:Offer;ground:Offer;roadParts:Road;groundParts:Ground;camera:Camera;scene:Scene;renderer:WebGLRenderer;
 held:()=>boolean;positive:()=>boolean;}>;
export type PhysicalPhase='recut-neutral'|'seated';
/** Private diagnostic, not an automatic scenery mode. Both physical owners
 * are changed together or neither is changed. Actual native draws, texture
 * samplers, MSAA and camera/geometry proof still belong in the runner. */
export function stageGeometryPair(a:Arming){
 const r=a.road.mesh,g=a.ground.mesh,rParent=r.parent,gParent=g.parent,
  rg=r.geometry,gg=g.geometry,rm=r.material,gm=g.material,
  rAfter=r.onAfterRender,gAfter=g.onAfterRender,rBefore=r.onBeforeRender,gBefore=g.onBeforeRender,
  ctx=a.renderer.getContext(),
  rp=r.position.clone(),gp=g.position.clone(),worldR=r.matrixWorld.clone(),worldG=g.matrixWorld.clone(),
  rLayer=r.layers.mask,gLayer=g.layers.mask,rOrder=r.renderOrder,gOrder=g.renderOrder;
 if(!rParent||!gParent||!r.visible||!g.visible||r===g||r.castShadow||g.castShadow||('wireframe'in rm&&rm.wireframe)||('wireframe'in gm&&gm.wireframe))return;
 const patch=new Mesh(a.roadParts.neutral,rm);patch.name='private seated road retessellation';
 patch.matrixAutoUpdate=false;patch.matrix.copy(r.matrix);
 patch.layers.mask=rLayer;patch.renderOrder=rOrder;patch.visible=false;
 let busy=false,disposed=false,terminate=false;
 const close=()=>{
  if(disposed)return;
  if(busy){terminate=true;return;}
  disposed=true;patch.removeFromParent();a.roadParts.dispose();a.groundParts.dispose();
 };
 const valid=()=>!disposed&&!terminate&&a.held()&&a.road.resident()&&a.ground.resident()&&a.roadParts.still()&&a.groundParts.still()&&
  a.renderer.getContext()===ctx&&!ctx.isContextLost()&&!a.renderer.getRenderTarget()&&!a.renderer.shadowMap.enabled&&
  !a.renderer.xr.isPresenting&&!a.renderer.getScissorTest()&&!a.scene.overrideMaterial&&r.parent===rParent&&g.parent===gParent&&
  r.geometry===rg&&g.geometry===gg&&r.material===rm&&g.material===gm&&r.onAfterRender===rAfter&&g.onAfterRender===gAfter&&
  r.onBeforeRender===rBefore&&g.onBeforeRender===gBefore&&r.position.equals(rp)&&g.position.equals(gp)&&r.matrixWorld.equals(worldR)&&
  g.matrixWorld.equals(worldG)&&r.layers.mask===rLayer&&g.layers.mask===gLayer&&r.renderOrder===rOrder&&g.renderOrder===gOrder&&
  !patch.parent&&!patch.visible;
 if(!valid()){close();return;}
 const observe=(owner:typeof r,base:typeof rAfter,touched:BufferGeometry,material:Material,inc:()=>void):typeof rAfter=>
  (R,S,C,geom,m,group)=>{
   base.call(owner,R,S,C,geom,m,group);
   if(busy&&R===a.renderer&&S===a.scene&&C===a.camera&&geom===touched&&m===material&&group===null)inc();
  };
 const draw=(phase:PhysicalPhase,submit:()=>void)=>{
  if(busy)throw Error('Physical road comparison is not reentrant');
  if(!valid()||(phase==='seated'&&!a.positive())){close();submit();return false;}
  const road=a.roadParts.retained,recast=phase==='seated'?a.roadParts.physical:a.roadParts.neutral,
   ground=phase==='seated'?a.groundParts.seated:a.groundParts.neutral;
  let countR=0,countP=0,countG=0;
  const roadT=observe(r,rAfter,road,rm,()=>countR++),groundT=observe(g,gAfter,ground,gm,()=>countG++);
  patch.geometry=recast;patch.onAfterRender=observe(patch,Mesh.prototype.onAfterRender,recast,rm,()=>countP++);
  busy=true;let paint=false;
  try{
   // Restrict the new patch to the same parent and model basis as the stock
   // road. In effect only the two chosen ground faces and eight road faces
   // are exchanged: originals remain the default on every rejected case.
   rParent.add(patch);
   if(patch.parent===rParent&&patch.matrix.equals(r.matrix)&&a.held()){
    r.geometry=road;g.geometry=ground;r.onAfterRender=roadT;g.onAfterRender=groundT;
    patch.matrixWorldNeedsUpdate=true;patch.visible=true;submit();
    paint=countR===1&&countP===1&&countG===1;
   }
  }finally{
   patch.visible=false;patch.removeFromParent();
   if(r.geometry===road)r.geometry=rg;
   if(g.geometry===ground)g.geometry=gg;
   if(r.onAfterRender===roadT)r.onAfterRender=rAfter;
   if(g.onAfterRender===groundT)g.onAfterRender=gAfter;
   busy=false;
   if(!valid())close();
  }
  if(!paint){close();submit();}
  return paint;
 };
 return Object.freeze({draw,close});
}
