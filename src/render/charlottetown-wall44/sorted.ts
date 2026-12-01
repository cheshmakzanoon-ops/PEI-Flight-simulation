/** Disarmed pre-projection/ordered-draw bridge. Only call from the existing
 * ready Q823 cap session boundary after independent native approval. */
import {Object3D,type Camera,type WebGLRenderer} from 'three';
import {paintReleased44,type Compatible44} from './compat.ts';
type Render=WebGLRenderer['render'];
type Draw=WebGLRenderer['renderBufferDirect'];
type Route=Readonly<{
  renderer:WebGLRenderer;camera:Camera;fit:Compatible44;
  /** Original route/flight/raster/generation only; unlike fit.current, must not ask for the old geometry during the authorized sorted draw. */
  permit:()=>boolean;releasedLinked:()=>boolean;candidateLinked:()=>boolean;
}>;
function install(host:object,k:string,exact:Function,replace:Function){
 const old=Object.getOwnPropertyDescriptor(host,k);
 if(typeof exact!=='function'||(old&&(!old.configurable||old.value!==exact))||(!old&&!Object.isExtensible(host)))return;
 try{Object.defineProperty(host,k,{value:replace,configurable:true,writable:true,enumerable:old?.enumerable??false});}catch{return;}
 return ()=>{
  if(Reflect.get(host,k)!==replace)return false;
  if(old)Object.defineProperty(host,k,old);
  else if(!Reflect.deleteProperty(host,k))return false;
  return true;
 };
}
export function paintWallsWithReleased44(q:Route,paint:()=>void){
 const {renderer:r,camera:c,fit}=q,
  {cap,material:wall,geometry:alternate}=fit,{o,geometry:stock,stock:sortMaterial,material:capMaterial}=cap,{mesh,scene}=o;
 const allowed=()=>q.permit()&&q.releasedLinked(),fall=()=>paintReleased44(cap,r,c,allowed,paint);
 if(!allowed()||!q.candidateLinked()||!fit.current()||mesh.onBeforeRender!==Object3D.prototype.onBeforeRender||
    mesh.onAfterRender!==Object3D.prototype.onAfterRender){fall();return false;}
 const down=r.renderBufferDirect,original=r.render;
 let active=false,projects=0,faces=0,used=false,good=true,earlyGeometryBack=false,drawBack=false,renderBack=false;
 const withCap=(drawMaterial:typeof wall,geometry:typeof alternate,args:Parameters<Draw>,that:WebGLRenderer)=>{
  cap.set(true);drawMaterial.uniformsNeedUpdate=true;
  try{return Reflect.apply(down,that,[args[0],args[1],geometry,drawMaterial,args[4],args[5]]);}
  finally{cap.set(false);drawMaterial.uniformsNeedUpdate=true;}
 };
 const draw:Draw=function(this:WebGLRenderer,...args){
  if(this!==r||args[4]!==mesh||!active)return Reflect.apply(down,this,args);
  const [camera,world,g,m,,group]=args;
  if(++faces===1&&camera===c&&world===scene&&g===alternate&&m===sortMaterial&&group===null&&
     allowed()&&q.candidateLinked()&&fit.submitting()&&fit.gain.value===0){
   used=true;return withCap(wall,alternate,args,this);
  }
  good=false;
  // Source owner was visibly submitted in ordinary Dispatch. On our own
  // failed scope, use its already resident old exact buffers and existing
  // released shader before unwinding instead of replaying scene or dropping cap.
  if(camera===c&&world===scene&&g===alternate&&m===sortMaterial&&group===null&&allowed()&&o.alive()){
   mesh.geometry=stock;
   try{return withCap(capMaterial,stock,args,this);}
   finally{if(mesh.geometry===stock)mesh.geometry=alternate;}
  }
  return Reflect.apply(down,this,args);
 };
 const project:Render=function(this:WebGLRenderer,...args){
  if(this!==r||args[0]!==scene||args[1]!==c)return Reflect.apply(original,this,args);
  if(++projects!==1||!allowed()){good=false;return Reflect.apply(original,this,args);}
  if(!q.candidateLinked()||!fit.current()){
   // This first genuine projection has not run yet. Use exactly one
   // released-cap-only render, never replay the outer world body.
   good=false;
   return paintReleased44(cap,r,c,allowed,()=>Reflect.apply(original,this,args));
  }
  mesh.geometry=alternate;active=true;
  try{return Reflect.apply(original,this,args);}
  finally{
   active=false;
   if(mesh.geometry===alternate){mesh.geometry=stock;earlyGeometryBack=true;}
   else good=false;
  }
 };
 const ud=install(r,'renderBufferDirect',down,draw);
 if(!ud){fall();return false;}
 const up=install(r,'render',original,project);
 if(!up){ud();fall();return false;}
 try{paint();}
 finally{renderBack=up();drawBack=ud();}
 return good&&earlyGeometryBack&&drawBack&&renderBack&&projects===1&&faces===1&&used&&fit.current()&&allowed();
}
