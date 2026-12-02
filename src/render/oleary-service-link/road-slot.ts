import {BufferAttribute,Material,Object3D,REVISION,type BufferGeometry,type Camera,type Mesh,type Scene,type WebGLRenderer} from 'three';

export type ServiceRoadPick = (oldGeometry:BufferGeometry)=>BufferGeometry|undefined;
const keys=['position','normal','color','roadSurface'] as const;
const clean=(g:BufferGeometry)=>g.index===null&&!g.indirect&&g.groups.length===0&&
 Object.keys(g.morphAttributes).length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&Object.keys(g.attributes).length===4;
const exactLanes=(g:BufferGeometry,rows:number)=>keys.every(k=>{
 const a=g.getAttribute(k),style=k==='roadSurface';
 return a instanceof BufferAttribute&&a.count===rows&&a.itemSize===(style?2:3)&&
  a.normalized===style&&(style?a.array instanceof Int8Array:a.array instanceof Float32Array);
});
/** Consultation only inside the incumbent already-matched draw. Never paints,
 * sets a descriptor, edits a sorted row, writes material state, or recovers. */
export function pickServiceGeometryAtRSlot(
 r:WebGLRenderer,scene:Scene,camera:Camera,owner:Mesh,original:BufferGeometry,base:Material,pick:ServiceRoadPick
):BufferGeometry|undefined{
 try{
  if(REVISION!=='187'||r.getRenderTarget()!==null||scene.overrideMaterial!==null||!r.sortObjects||
     !owner.visible||!base.visible||base.transparent||owner.geometry!==original||owner.material!==base||
     owner.onBeforeRender!==Object3D.prototype.onBeforeRender||owner.onAfterRender!==Object3D.prototype.onAfterRender||
     base.onBeforeRender!==Material.prototype.onBeforeRender||!clean(original)||!exactLanes(original,5532))return;
  const usable=()=>{
   const list=r.renderLists.get(scene,0);
   if(list.transparent.some(x=>x.object===owner)||list.transmissive.some(x=>x.object===owner))return false;
   let count=0;
   for(const row of list.opaque){
    if(row.object!==owner)continue;
    if(++count!==1||row.geometry!==original||row.material!==base||row.group!==null)return false;
   }
   return count===1&&owner.geometry===original&&owner.material===base&&camera.layers.test(owner.layers);
  };
  if(!usable())return;
  const picked=pick(original);
  const oldBound=original.boundingSphere,newBound=picked?.boundingSphere;
  if(!picked||picked===original||!oldBound||!newBound||!newBound.equals(oldBound)||
     !clean(picked)||!exactLanes(picked,5676)||!usable())return;
  return picked;
 }catch{return undefined;}
}
