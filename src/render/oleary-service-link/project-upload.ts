import {
 Mesh,MeshBasicMaterial,BufferAttribute,REVISION,
 type BufferGeometry,type Camera,type Scene,type WebGLRenderer
} from 'three';

type Upload=Readonly<{current:()=>boolean;retire:()=>void}>;
type Projection=Readonly<{painted:boolean;upload?:Upload}>;
/** A one-projection upload, not another draw. Three r187 visits a visible
 * mesh and uploads its attributes, then enqueues nothing when its material
 * is invisible. Only a caller's unchanged ordinary stock render can warm it. */
export function uploadServiceForDirect(
 r:WebGLRenderer,scene:Scene,camera:Camera,geometry:BufferGeometry,paint:()=>void,permitted:()=>boolean
): Projection {
 const gl=r.getContext(),canvas=r.domElement;
 let invalid=false, kept=false;
 const retire=()=>{
  invalid=true;
  canvas.removeEventListener('webglcontextlost',retire);
  canvas.removeEventListener('webglcontextrestored',retire);
 };
 const steady=()=>!invalid&&REVISION==='187'&&r.domElement===canvas&&r.getContext()===gl&&
  !gl.isContextLost()&&r.getRenderTarget()===null&&scene.overrideMaterial===null&&permitted();
 if(!steady()||camera.layers.mask!==1)return {painted:false};
 const lanes=Object.entries(geometry.attributes).map(([k,a])=>a instanceof BufferAttribute ?
  [k,a,a.version,a.array] as const : undefined);
 if(lanes.length!==4||!lanes.every(x=>x!==undefined))return {painted:false};
 const m=new MeshBasicMaterial({visible:false});
 const carrier=new Mesh(geometry,m);
 carrier.visible=true;carrier.frustumCulled=false;
 const start=r.info.render.frame,render=r.render;
 let calls=0,matched=0;
 const witness:typeof render=function(this:WebGLRenderer,s,c){
  calls++;
  if(this===r&&s===scene&&c===camera&&carrier.parent===scene&&carrier.visible&&!m.visible)matched++;
  return render.call(this,s,c);
 };
 try {
  canvas.addEventListener('webglcontextlost',retire);
  canvas.addEventListener('webglcontextrestored',retire);
  scene.add(carrier);
  if(carrier.parent!==scene||r.render!==render||!steady())return {painted:false};
  r.render=witness;
  paint();
  if(!steady()||calls!==1||matched!==1||r.render!==witness||r.info.render.frame!==start+1||
     !carrier.visible||carrier.parent!==scene||m.visible||carrier.material!==m||carrier.geometry!==geometry)return {painted:true};
  kept=true;
  return {painted:true,upload:{retire,current:()=>steady()&&r.info.render.frame>=start+1&&
    Object.keys(geometry.attributes).length===lanes.length&&
    lanes.every(([k,a,v,b])=>geometry.attributes[k]===a&&a.version===v&&a.array===b)}};
 }finally{
  if(r.render===witness)r.render=render;
  scene.remove(carrier);
  m.dispose();
  if(!kept)retire();
 }
}
