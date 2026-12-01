import {Object3D,REVISION,type BufferGeometry,type Camera,type Mesh,type Scene,type ShaderMaterial,type WebGLRenderer} from 'three';
import {issueRoadsideSorted} from './roadside-sorted-choice.ts';
import type {RoadsideExtension} from './index.ts';
import {RoadsidePaint,type RoadsidePeers} from './roadside-frame.ts';
type Return=ReturnType<typeof issueRoadsideSorted>;
type DrawResult=Return|'unsubmitted'|'owner-lost'|'unmounted';
type Port=Readonly<{material:ShaderMaterial;current:()=>boolean}>;
type Entry=Readonly<{
 renderer:WebGLRenderer;camera:Camera;scene:Scene;flight:object;mesh:Mesh;donor:ShaderMaterial;old:BufferGeometry;
 option:RoadsideExtension;peers:RoadsidePeers;
 root:()=>boolean; incumbent:Port;foundation:Port;
}>;
const safe=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
function oneQueue(q:Entry){
 // Checked only in the actual original sorted Q, never during the G/R
 // look-ahead. It prevents a late duplicate native owner's second slot.
 const {renderer:r,scene,peers,mesh,option}=q;
 const list=r.renderLists.get(scene,0), ids=[peers.ground.mesh,peers.road.mesh,mesh];
 const g=[peers.ground.geometry,peers.road.geometry,option.shape.geometry];
 if(REVISION!=='187'||list.transmissive.some(x=>ids.includes(x.object as Mesh))||
    list.transparent.some(x=>ids.includes(x.object as Mesh)))return false;
 const found=[-1,-1,-1];
 for(const [i,row]of list.opaque.entries()){
  const k=ids.indexOf(row.object as Mesh);
  if(k<0)continue;
  if(found[k]>=0||row.geometry!==g[k]||ids[k].geometry!==g[k]||row.group!==null||
     (k===2?row.material!==q.donor:row.material!==ids[k].material))return false;
  found[k]=i;
 }
 return found[0]>=0&&found[0]<found[1]&&found[1]<found[2];
}
export function submitRoadsideFrame(q:Entry,body:(rail?:RoadsidePaint)=>void):DrawResult{
 const {renderer:r,scene,camera,mesh,option}=q, g=option.shape.geometry;
 const key='renderBufferDirect',prior=Object.getOwnPropertyDescriptor(r,key),raw=r[key];
 const normal=()=>mesh.parent===scene&&mesh.material===q.donor&&
  mesh.onBeforeRender===Object3D.prototype.onBeforeRender&&mesh.onAfterRender===Object3D.prototype.onAfterRender;
 if(typeof raw!=='function'||(prior&&(!prior.configurable||prior.value!==raw))||(!prior&&!Object.isExtensible(r))||
    mesh.geometry!==q.old||!normal()||!safe(q.root)||!safe(option.shape.current)){
  return 'unmounted' as const;
 }
 const rail=new RoadsidePaint({renderer:r,camera,scene,flight:q.flight,building:{mesh,geometry:g},peers:q.peers,current:q.root});
 let used=false,choice:Return|'unsubmitted'|'owner-lost'='unsubmitted';
 const apply:WebGLRenderer['renderBufferDirect']=function(this:WebGLRenderer,c,s,b,m,o,k){
  if(this!==r||o!==mesh||b!==g)return raw.call(this,c,s,b,m,o,k);
  if(used||c!==camera||s!==scene||m!==q.donor||k!==null||!normal()||mesh.geometry!==g){
   rail.disturb();choice='owner-lost';
   return raw.call(this,c,s,q.old,m,o,k);
  }
  used=true;const {calls,triangles,frame}=r.info.render;
  const current=(n=Infinity)=>mesh.geometry===g&&normal()&&safe(q.root)&&option.submitting(n);
  const peer=()=>oneQueue(q)&&rail.choose({renderer:r,camera,scene,flight:q.flight,mesh,geometry:g,current:q.incumbent.current});
  choice=issueRoadsideSorted({uploaded:g,old:q.old,donor:q.donor,isExactUpload:()=>current(),enhanced:{material:option.material,
    current:()=>option.linked()&&q.incumbent.current(),peersReturned:peer,gain:option.gain,dirty:()=>{option.material.uniformsNeedUpdate=true;}},
   incumbent:{...q.incumbent,count:option.shape.oldDraw,withinPrefix:()=>current(option.shape.oldDraw)},
   foundation:{...q.foundation,count:option.shape.roofDraw,withinPrefix:()=>current(option.shape.roofDraw)}},
   (x,y)=>raw.call(this,c,s,x,y,o,k));
  const E=choice==='enhanced'?option.shape.fullDraw:choice==='incumbent'?option.shape.oldDraw:
   choice==='foundation'?option.shape.roofDraw:0;
  if(choice!=='ordinary'&&(r.info.render.frame!==frame||r.info.render.calls!==calls+1||r.info.render.triangles!==triangles+E/3))
   choice='owner-lost';
 };
 try{Object.defineProperty(r,key,{value:apply,configurable:true,writable:true,enumerable:prior?.enumerable??false});}
 catch{rail.close();return 'unmounted' as const;}
 try{mesh.geometry=g;body(rail);}
 finally{
  rail.close();
  if(mesh.geometry===g)mesh.geometry=q.old;
  else choice='owner-lost';
  if(r[key]===apply){
   if(prior)Object.defineProperty(r,key,prior);
   else if(!Reflect.deleteProperty(r,key))choice='owner-lost';
  }else choice='owner-lost';
 }
 return choice;
}
