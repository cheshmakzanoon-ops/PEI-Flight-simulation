import {Object3D} from 'three';
import type {Camera, BufferGeometry, Mesh, Scene, ShaderMaterial, WebGLRenderer} from 'three';
type Call=WebGLRenderer['renderBufferDirect'];
export type HarbourDraw=Readonly<{renderer:WebGLRenderer;camera:Camera;scene:Scene;mesh:Mesh;
 old:BufferGeometry;donor:ShaderMaterial;geometry:BufferGeometry;material:ShaderMaterial}>;
/** The real renderer uploads the alternate buffers in its normal projection
 * traversal. Keep the original material and sort slot, substituting the shader
 * only at its exact opaque native submission. This path is not a scene draw. */
export function submitHarbourFrame(s:HarbourDraw,live:()=>boolean,body:()=>void){
 const r=s.renderer,key='renderBufferDirect',prior=Object.getOwnPropertyDescriptor(r,key);
 const down=r[key],mesh=s.mesh;
 if(typeof down!=='function'||(prior&&(!prior.configurable||prior.value!==down))||
    (!prior&&!Object.isExtensible(r))||mesh.geometry!==s.old||mesh.material!==s.donor||
    mesh.onBeforeRender!==Object3D.prototype.onBeforeRender||mesh.onAfterRender!==Object3D.prototype.onAfterRender){
  body();return false;
 }
 let used=false;
 const apply:Call=function(this:WebGLRenderer,camera,scene,g,m,object,group){
  if(this===r&&object===mesh&&g===s.geometry){
   if(!used&&camera===s.camera&&scene===s.scene&&m===s.donor&&group===null&&
      mesh.geometry===s.geometry&&mesh.material===s.donor&&live()){
    used=true;
    return down.call(this,camera,scene,g,s.material,object,group);
   }
   // The original buffers were rendered in Dispatch and remain owned.
   return down.call(this,camera,scene,s.old,m,object,group);
  }
  return down.call(this,camera,scene,g,m,object,group);
 };
 try{Object.defineProperty(r,key,{value:apply,configurable:true,writable:true,enumerable:prior?.enumerable??false});}
 catch{body();return false;}
 try{mesh.geometry=s.geometry;body();}
 finally{
  if(mesh.geometry===s.geometry)mesh.geometry=s.old;
  else used=false;
  if(r[key]===apply){
   if(prior)Object.defineProperty(r,key,prior);
   else Reflect.deleteProperty(r,key);
  }else used=false;
 }
 return used;
}
