import {Object3D,REVISION,type WebGLRenderer} from 'three';
import type {Artwork,Context,JoinedRoad,RoadRoofChoice} from './native.types.ts';
type Args=Parameters<WebGLRenderer['renderBufferDirect']>;
type ReturnProof=Readonly<{before:()=>void|(()=>void);disturb:()=>void}>;
export const safe=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
/** Non-mutating guard on the already constructed r187 default sorted queue.
 * Exact ordinals vary with genuine movement: require one road and one later
 * original compound roof item; never sort/mount a helper object. */
export function stillQueuedAfterRoad(ctx:Context,j:JoinedRoad,roof:RoadRoofChoice){
 const {renderer:r,scene}=ctx;
 if(REVISION!=='187'||roof.scene!==scene||!safe(roof.live))return false;
 const list=r.renderLists.get(scene,0);
 let roadAt=-1,roofAt=-1;
 for(const item of list.transmissive)if(item.object===j.owner.mesh||item.object===roof.mesh)return false;
 for(const item of list.transparent)if(item.object===j.owner.mesh||item.object===roof.mesh)return false;
 for(const [i,item]of list.opaque.entries()){
  if(item.object===j.owner.mesh){
   if(roadAt!==-1||item.geometry!==j.joined||item.material!==j.owner.material||item.group!==null)return false;
   roadAt=i;
  }else if(item.object===roof.mesh){
   if(roofAt!==-1||item.geometry!==roof.geometry||item.material!==roof.donor||
       roof.mesh.geometry!==roof.geometry||roof.mesh.material!==roof.donor||item.group!==null)return false;
   roofAt=i;
  }
 }
 return roadAt!==-1&&roofAt>roadAt;
}
/** Replace the *material argument* of one genuine existing joined sorted
 * draw. Never repeat the world callback, including exceptions. */
export function submitJunctionMaterial(ctx:Context,source:JoinedRoad,art:Artwork,canSubstitute:()=>boolean,paint:()=>void,returned?:ReturnProof){
 const {renderer:r,camera,scene}=ctx,o=source.owner,mesh=o.mesh,key='renderBufferDirect';
 const prior=Object.getOwnPropertyDescriptor(r,key),draw=r[key];
 if(typeof draw!=='function'||(prior&&(!prior.configurable||prior.value!==draw))||(!prior&&!Object.isExtensible(r))||
    mesh.geometry!==o.geometry||mesh.material!==o.material||mesh.onBeforeRender!==Object3D.prototype.onBeforeRender||
    mesh.onAfterRender!==Object3D.prototype.onAfterRender||art.gain.value!==0){
  paint();return false;
 }
 let used=false,duplicate=false,restored=false;
 const wrapper=function(this:WebGLRenderer,...a:Args){
  const [c,s,g,m,obj,k]=a;
  if(this===r&&obj===mesh){
   if(used){duplicate=true;returned?.disturb();}
   else if(c===camera&&s===scene&&g===source.joined&&g===mesh.geometry&&m===o.material&&m===mesh.material&&k===null&&
      art.gain.value===0&&safe(canSubstitute)&&safe(art.currentDraw)){
    used=true;
    try{
     art.gain.value=1;const receipt=returned?.before();
     const result=Reflect.apply(draw,this,[c,s,g,art.material,obj,k]);receipt?.();return result;
    }
    finally{art.gain.value=0;}
   }
  }
  return Reflect.apply(draw,this,a);
 };
 try{Object.defineProperty(r,key,{value:wrapper,configurable:true,writable:true,enumerable:prior?.enumerable??false});}
 catch{paint();return false;}
 try{paint();}
 finally{
  if(r[key]===wrapper){
   try{
    if(prior){Object.defineProperty(r,key,prior);restored=true;}
    else restored=Reflect.deleteProperty(r,key);
   }catch{/* A foreign newer descriptor is not ours to overwrite. */}
  }
 }
 return used&&!duplicate&&restored&&mesh.geometry===o.geometry&&mesh.material===o.material&&art.gain.value===0;
}
