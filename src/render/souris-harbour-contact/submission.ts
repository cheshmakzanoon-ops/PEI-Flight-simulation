/** Physical material swap at an existing sorted cap owner. No geometry or state
 * changes to the Three scene, and no repaint on failures. */
import {Object3D} from 'three';
import type {BufferGeometry,Camera,Mesh,Scene,ShaderMaterial,WebGLRenderer} from 'three';
type Args=Parameters<WebGLRenderer['renderBufferDirect']>;
type ReturnProof=Readonly<{before:()=>void|(()=>void);disturb:()=>void}>;
export type CurrentSourisGround=Readonly<{
 renderer:WebGLRenderer;camera:Camera;scene:Scene;mesh:Mesh;geometry:BufferGeometry;
 stock:ShaderMaterial;art:ShaderMaterial;live:()=>boolean;gain:(s:boolean)=>void;submitted?:()=>void;returned?:ReturnProof;
}>;
export function submitSourisGroundFrame(q:CurrentSourisGround,paint:()=>void){
 const {renderer:r,mesh,geometry,stock,art}=q;
 const method='renderBufferDirect',prior=Object.getOwnPropertyDescriptor(r,method),draw=r[method];
 if(typeof draw!=='function'||(prior&&(!prior.configurable||prior.value!==draw))||(!prior&&!Object.isExtensible(r))||
    mesh.parent!==q.scene||mesh.geometry!==geometry||mesh.material!==stock||!q.live()||
    mesh.onBeforeRender!==Object3D.prototype.onBeforeRender||mesh.onAfterRender!==Object3D.prototype.onAfterRender){
  paint();return false;
 }
 let used=false,restored=false,displaced=false;
 const typed=function(this:WebGLRenderer,...a:Args){
  const [camera,scene,g,m,o,k]=a;
  if(this===r&&o===mesh){
   if(!used&&camera===q.camera&&scene===q.scene&&g===geometry&&m===stock&&k===null&&q.live()){
    used=true;
    try{
     q.gain(true);const receipt=q.returned?.before();
     const result=Reflect.apply(draw,this,[camera,scene,g,art,o,k]);q.submitted?.();receipt?.();return result;
    }
    finally{q.gain(false);}
   }
   if(used){displaced=true;q.returned?.disturb();}
  }
  return Reflect.apply(draw,this,a);
 };
 try{Object.defineProperty(r,method,{value:typed,configurable:true,writable:true,enumerable:prior?.enumerable??false});}
 catch{paint();return false;}
 try{paint();}
 finally{
  if(r[method]===typed){
   if(prior)Object.defineProperty(r,method,prior);
   else Reflect.deleteProperty(r,method);
   restored=true;
  }
 }
 return used&&restored&&!displaced&&mesh.geometry===geometry&&mesh.material===stock&&q.live();
}
