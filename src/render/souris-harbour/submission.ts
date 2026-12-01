import {Object3D} from 'three';
import type {Camera, BufferGeometry, Mesh, Scene, ShaderMaterial, WebGLRenderer} from 'three';
type Call=WebGLRenderer['renderBufferDirect'];
export type HarbourDraw=Readonly<{renderer:WebGLRenderer;camera:Camera;scene:Scene;mesh:Mesh;
 old:BufferGeometry;donor:ShaderMaterial;geometry:BufferGeometry;material:ShaderMaterial}>;
/** The real renderer uploads the alternate buffers in its normal projection
 * traversal. Keep the original material and sort slot, substituting the shader
 * only at its exact opaque native submission. This path is not a scene draw. */
type Fallback=Readonly<{count:number;material:ShaderMaterial;live:()=>boolean}>;
export function submitHarbourFrame(s:HarbourDraw,live:()=>boolean,body:()=>void,fallback?:Fallback){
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
   // The candidate was uploaded in normal projection. Only its signed
   // old index prefix and untouched old attributes are drawn if the extra
   // treatment fails before the (single) real opaque sorted draw.
   if(!used&&fallback&&camera===s.camera&&scene===s.scene&&m===s.donor&&group===null&&
      mesh.geometry===s.geometry&&mesh.material===s.donor&&s.geometry.drawRange.start===0&&
      s.geometry.drawRange.count===Infinity&&s.geometry.index&&Number.isSafeInteger(fallback.count)&&
      fallback.count>0&&fallback.count%3===0&&fallback.count<s.geometry.index.count&&fallback.live()){
    used=true;
    try{s.geometry.setDrawRange(0,fallback.count);return down.call(this,camera,scene,g,fallback.material,object,group);}
    finally{s.geometry.setDrawRange(0,Infinity);}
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
