import {Object3D,REVISION,type WebGLRenderer,type Camera,type Scene,type Mesh,type ShaderMaterial}from 'three';
import {safe,type PreparedGeometry}from './codec.ts';
import {ART}from './asset.generated.ts';
export type Context={renderer:WebGLRenderer;camera:Camera;scene:Scene};
export type RoofChoice=Readonly<{material:ShaderMaterial;gain:{value:number};amount:number}>;
export type ArtDraw={owned:PreparedGeometry;material:ShaderMaterial;gain:{value:number};live:()=>boolean;roof?:()=>RoofChoice|undefined};
type Args=Parameters<WebGLRenderer['renderBufferDirect']>;
const isExpectedSorted=(ctx:Context,m:Mesh,art:ArtDraw,stock:ShaderMaterial)=>{
 const list=ctx.renderer.renderLists.get(ctx.scene,0);
 if(list.transparent.some(x=>x.object===m)||list.transmissive.some(x=>x.object===m))return false;
 let one=0;
 for(const x of list.opaque){if(x.object!==m)continue;
  if(x.geometry!==art.owned.geometry||x.material!==stock||x.group!==null||++one>1)return false;
 }
 return one===1;
};
/** r187 uploads BufferGeometry only during traversal, before the actual
 * shader draw. Keep the same stock mesh/material/sort bounds; a prefix-only
 * CPU loan makes even a denied at-the-queue branch draw exact original E.
 * Originals, their joint parent, terrain and roads are never re-rendered. */
export function drawTwoExteriors(ctx:Context,mesh:Mesh,stock:ShaderMaterial,art:ArtDraw,
 pairAndWorld:()=>boolean,paint:()=>void){
 const {renderer:r,scene,camera}=ctx,key='renderBufferDirect',old=r[key];
 const d=Object.getOwnPropertyDescriptor(r,key),original=mesh.geometry,alternate=art.owned.geometry;
 if(REVISION!=='187'||typeof old!=='function'||(d&&(!d.configurable||d.value!==old))||(!d&&!Object.isExtensible(r))||
    mesh.parent!==scene||mesh.material!==stock||mesh.onBeforeRender!==Object3D.prototype.onBeforeRender||
    mesh.onAfterRender!==Object3D.prototype.onAfterRender||art.gain.value!==0||!safe(pairAndWorld)||
    !safe(art.live)||!safe(()=>art.owned.ready())||!safe(()=>art.owned.matchesOriginal(mesh,original))){
  paint();return false;
 }
 let used=false,duplicate=false,restored=false;
 const wrapped=function(this:WebGLRenderer,...args:Args){
  const [c,s,g,mat,o,k]=args;
  if(o===mesh&&this===r){
   if(used)duplicate=true;
   if(!used&&c===camera&&s===scene&&g===alternate&&mesh.geometry===g&&mat===stock&&mesh.material===stock&&k===null&&
      art.gain.value===0&&safe(pairAndWorld)&&safe(art.live)&&safe(()=>art.owned.ready(true))&&
      safe(()=>isExpectedSorted(ctx,mesh,art,stock))){
    // Choose only after the true A slot qualifies. Optional failure
    // cannot undo A, admit bare Q or trigger an extra renderer descriptor.
    let roof:RoofChoice|undefined;
    try{
     const q=art.roof?.();
     if(q&&q.material!==art.material&&q.gain!==art.gain&&q.gain.value===0&&Number.isFinite(q.amount)&&q.amount>0&&q.amount<=1)roof=q;
    }catch{/* Unknown optional ownership declines to warmed A. */}
    used=true;alternate.setDrawRange(0,Infinity);art.gain.value=1;art.material.uniformsNeedUpdate=true;
    try{
     if(!roof)return Reflect.apply(old,this,[c,s,alternate,art.material,o,k]);
     roof.gain.value=roof.amount;roof.material.uniformsNeedUpdate=true;
     return Reflect.apply(old,this,[c,s,alternate,roof.material,o,k]);
    }finally{
     if(roof){roof.gain.value=0;roof.material.uniformsNeedUpdate=true;}
     art.gain.value=0;art.material.uniformsNeedUpdate=true;alternate.setDrawRange(0,ART.oldIndexed);
    }
   }
  }
  return Reflect.apply(old,this,args);
 };
 try{Object.defineProperty(r,key,{value:wrapped,enumerable:d?.enumerable??false,configurable:true,writable:true});}
 catch{paint();return false;}
 try{
  alternate.setDrawRange(0,ART.oldIndexed);
  mesh.geometry=alternate;
  paint();
 }finally{
  if(mesh.geometry===alternate)mesh.geometry=original;
  alternate.setDrawRange(0,Infinity);art.gain.value=0;
  if(r[key]===wrapped){try{if(d){Object.defineProperty(r,key,d);restored=true;}
   else restored=Reflect.deleteProperty(r,key);}catch{/* Never overwrite a foreign new hook. */}}
 }
 return used&&!duplicate&&restored&&mesh.geometry===original&&mesh.material===stock;
}
