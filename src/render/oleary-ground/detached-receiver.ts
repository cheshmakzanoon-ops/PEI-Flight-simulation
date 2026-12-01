import {Group,Mesh,Object3D,ShaderMaterial,Vector3,type Camera,type Scene,type WebGLRenderer} from 'three';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import {submitSourisGroundFrame as paintOriginalLandOnce} from '../souris-harbour-contact/submission.ts';
import {buildLocalContactFork,type GroundMaskPlan} from './contact.ts';

const safe=(f:()=>boolean)=>{try{return f();}catch{return false;}};
const checkedSun=new Vector3(-.60,.74,-.31).normalize();
type Receiver={renderer:WebGLRenderer;camera:Camera;scene:Scene;mesh:Mesh;current:()=>boolean;};
export async function prepareLandContact(
 receiver:Receiver,signature:GroundMaskPlan,bytes:Uint8Array<ArrayBuffer>,signal:AbortSignal,
){
 const {mesh,scene,camera,renderer}=receiver,stock=mesh.material,geometry=mesh.geometry;
 if(!(stock instanceof ShaderMaterial)||geometry.index?.count!==75264||mesh.parent!==scene||!mesh.visible||
  mesh.onBeforeRender!==Object3D.prototype.onBeforeRender||mesh.onAfterRender!==Object3D.prototype.onAfterRender||
  mesh.castShadow||mesh.receiveShadow||geometry.groups.length||geometry.drawRange.start!==0||geometry.drawRange.count!==Infinity)return;
 const sourceSun=stock.uniforms.sun;
 const liveOwner=()=>mesh.parent===scene&&mesh.visible&&mesh.geometry===geometry&&mesh.material===stock&&
  stock.uniforms.sun===sourceSun&&sourceSun?.value instanceof Vector3&&sourceSun.value.equals(checkedSun)&&safe(receiver.current);
 if(!liveOwner()||signal.aborted)return;
 const material=await buildLocalContactFork(stock,signature,bytes);
 if(!material)return;
 let retired=false,retained=false,drawing=false;
 try{
  if(!liveOwner()||signal.aborted)return;
  // Compile only the fork against the live scene; it is not a second receiver.
  const detached=new Group().add(new Mesh(geometry,material.material));
  const link=await olearyLinkPrograms(renderer,camera,scene,1,true,4200)(detached,signal);
  if(!link||!link()||!liveOwner()||signal.aborted)return;
  const gl=renderer.getContext();
  const readProgram=()=> (renderer.properties.get(material.material) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
  const program=readProgram();
  if(!program||gl.getUniformLocation(program,'olearyDryContactMask')===null||
   gl.getUniformLocation(program,'olearyDryContactWorld')===null||gl.getUniformLocation(program,'olearyDryContactGain')===null)return;
  const alive=()=>!retired&&readProgram()===program&&material.current()&&safe(link)&&liveOwner();
  retained=true;
  const dispose=()=>{if(!retired){retired=true;if(!drawing)material.dispose();}};
  return {alive,dispose,paint(body:()=>void,allowed:()=>boolean){
   if(!alive()||!safe(allowed)||drawing){body();return false;}
   drawing=true;
   try{
    return paintOriginalLandOnce({renderer,camera,scene,mesh,geometry,stock,art:material.material,
     live:()=>alive()&&safe(allowed),gain:on=>{
      material.gain.value=on?1:0;material.material.uniformsNeedUpdate=true;
     }}, body);
   }finally{drawing=false;if(retired)material.dispose();}
  }};
 }finally{if(!retained)material.dispose();}
}
