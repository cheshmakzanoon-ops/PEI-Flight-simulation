import {MeshStandardMaterial,type BufferGeometry,type Mesh,type PerspectiveCamera,type Scene,type WebGLRenderer} from 'three';
type Owner={mesh:Mesh<BufferGeometry,MeshStandardMaterial>;geometry:BufferGeometry;original:MeshStandardMaterial;detail:MeshStandardMaterial};
type Result='original'|'owner-culled'|'one-sorted-slot';
const yes=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
/** Detached #849 coactivation seam, modeled on the verified Summerside loan.
 * Only the one existing sorted R row is borrowed, never renderBufferDirect.
 * A separately verified Q loan can still guard its exact native descriptor.
 * Row observation alone is not proof of actual rendering. */
export function lendSourisSortedRoadMaterial(r:WebGLRenderer,scene:Scene,cam:PerspectiveCamera,o:Owner,permit:()=>boolean,body:()=>void):Result{
 const {mesh,geometry:g,original:a,detail:b}=o;
 const room=r.renderLists.get(scene,0),key='sort',sort=room[key],old=Object.getOwnPropertyDescriptor(room,key);
 const frame=r.info.render.frame,draw=r.renderBufferDirect;
 const structure=()=>a!==b&&mesh.geometry===g&&mesh.material===a&&mesh.visible&&mesh.layers.test(cam.layers)&&!!mesh.parent&&
  g.index===null&&!g.getIndirect()&&g.drawRange.start===0&&g.drawRange.count===Infinity&&g.groups.length===0&&
  Object.keys(g.morphAttributes).length===0&&g.getAttribute('position')?.count===8424&&g.getAttribute('roadSurface')?.count===8424&&
  a instanceof MeshStandardMaterial&&b instanceof MeshStandardMaterial&&a.visible&&b.visible&&!a.transparent&&!b.transparent&&
  a.depthTest&&b.depthTest&&a.depthWrite&&b.depthWrite&&a.side===b.side&&a.alphaToCoverage===b.alphaToCoverage&&
  a.polygonOffset===b.polygonOffset&&a.polygonOffsetFactor===b.polygonOffsetFactor&&a.polygonOffsetUnits===b.polygonOffsetUnits&&
  a.depthFunc===b.depthFunc&&a.blending===b.blending&&a.blendEquation===b.blendEquation&&a.blendSrc===b.blendSrc&&a.blendDst===b.blendDst&&
  a.blendEquationAlpha===b.blendEquationAlpha&&a.blendSrcAlpha===b.blendSrcAlpha&&a.blendDstAlpha===b.blendDstAlpha&&
  a.colorWrite===b.colorWrite&&a.premultipliedAlpha===b.premultipliedAlpha;
 if(!old?.configurable||!Object.hasOwn(old,'value')||old.value!==sort||typeof sort!=='function'||!structure()||!yes(permit)){
  body();return 'original';
 }
 type Row=(typeof room.opaque)[number];
 let row:Row|undefined,sorts=0,entered=false,correct=false;
 const wrapper:typeof sort=function(this:typeof room,...args){
  Reflect.apply(sort,this,args);
  if(++sorts!==1||this!==room||room.sort!==wrapper||r.info.render.frame!==frame+1||!structure()||!yes(permit))return;
  if(room.transmissive.some(x=>x.object===mesh)||room.transparent.some(x=>x.object===mesh)){entered=true;return;}
  const matches=room.opaque.filter(x=>x.object===mesh);
  if(!matches.length)return;
  entered=true;
  const owned=matches[0];
  if(matches.length!==1||owned.geometry!==g||owned.material!==a||owned.group!==null||
     Object.getOwnPropertyDescriptor(owned,'material')?.writable!==true)return;
  owned.material=b;row=owned;
 };
 try{Object.defineProperty(room,key,{...old,value:wrapper});}catch{body();return 'original';}
 try{body();}
 finally{
  if(row?.material===b)row.material=a;
  if(room.sort===wrapper){Object.defineProperty(room,key,old);correct=true;}
 }
 if(!correct||sorts!==1||r.info.render.frame!==frame+1||r.renderBufferDirect!==draw||!structure()||!yes(permit))return 'original';
 return row?'one-sorted-slot':entered?'original':'owner-culled';
}
