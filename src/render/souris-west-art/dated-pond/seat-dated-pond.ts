import {BufferAttribute,Box3,Vector3,type BufferGeometry,type TypedArray} from 'three';
import {composeDatedPond} from './compose-dated-pond.ts';
type Lane=Float32Array|Uint8Array|Uint16Array|Int16Array;
type Held={key:string;attr:BufferAttribute;array:TypedArray;version:number;width:number;normalized:boolean};
const lanes=['color','facadeStyle','normal','position','sr296Part','swSiding','topFlag','townWallFit','uv'];
const keyOrder=['E',...lanes];
const pristine=(g:BufferGeometry)=>g.drawRange.start===0&&g.drawRange.count===Infinity&&g.groups.length===0&&
  !g.getIndirect()&&!g.morphTargetsRelative&&Object.keys(g.morphAttributes).length===0;
const read=(g:BufferGeometry,k:string)=>k==='E'?g.index:g.getAttribute(k);
function hold(g:BufferGeometry) {
 if(!pristine(g)||Object.keys(g.attributes).sort().join(',')!==lanes.join(','))return;
 const h:Held[]=[];
 for(const key of keyOrder){
  const attr=read(g,key);if(!(attr instanceof BufferAttribute)||attr.updateRanges.length)return;
  h.push({key,attr,array:attr.array,version:attr.version,width:attr.itemSize,normalized:attr.normalized});
 }
 return {h,live:()=>pristine(g)&&
   Object.keys(g.attributes).length===lanes.length&&h.every(c=>read(g,c.key)===c.attr&&c.attr.array===c.array&&
   c.attr.version===c.version&&c.attr.itemSize===c.width&&c.attr.normalized===c.normalized&&!c.attr.updateRanges.length)};
}
/** Optional geometry supply only. Never turns on the actor, changes a draw or expands its culling radius.
 * At any missing asset, abort, stale donor, invalid footprint or competing owner, return no lease. */
export async function prepareDatedPondSeat(
 donor:BufferGeometry,exactBytes:Uint8Array,signal:AbortSignal,owns:()=>boolean,
){
 const permitted=()=>!signal.aborted&&safe(owns);
 if(!permitted())return;
 const a=hold(donor),bs=donor.boundingSphere,bb=donor.boundingBox;
 if(!a||!bs||!Number.isFinite(bs.radius)||bs.radius<=0||!bs.center.toArray().every(Number.isFinite))return;
 const sphere=bs.clone(),box=bb?.clone(),prefix=read(donor,'position');
 if(!(prefix instanceof BufferAttribute))return;
 const volume=box??new Box3().setFromBufferAttribute(prefix);
 if(volume.isEmpty()||![...volume.min,...volume.max].every(Number.isFinite))return;
 const oldLive=()=>permitted()&&a.live()&&donor.boundingSphere===bs&&bs.equals(sphere)&&
   donor.boundingBox===bb&&(!bb||bb.equals(box!));
 if(!oldLive())return;
 let geometry:BufferGeometry|undefined,kept=false;
 try{
  const view=Object.fromEntries(a.h.map(x=>[x.key,x.array])) as Readonly<Record<string,Lane>>;
  const composed=await composeDatedPond(exactBytes,view);
  geometry=composed.geometry;
  if(!oldLive())return;
  const position=read(geometry,'position');if(!(position instanceof BufferAttribute))return;
  const temp=new Vector3();
  for(let i=composed.protectedPositionPrefixRows;i<position.count;i++){
    temp.fromBufferAttribute(position,i);
    if(!volume.containsPoint(temp)||!sphere.containsPoint(temp))return;
  }
  const newSphere=sphere.clone(),newBox=box?.clone()??null;
  geometry.boundingSphere=newSphere;geometry.boundingBox=newBox;
  const g=geometry, prepared=hold(g);if(!prepared)return;
  let released=false;
  const current=()=>!released&&oldLive()&&prepared.live()&&g.boundingSphere===newSphere&&newSphere.equals(sphere)&&
    g.boundingBox===newBox&&(!newBox||newBox.equals(box!));
  const release=()=>{if(released)return;released=true;g.dispose();};
  if(!current())return;
  kept=true;
  return Object.freeze({geometry:g,current,release,oldElementWords:composed.oldElementWords,newElementWords:composed.newElementWords});
 }catch{return;}finally{if(!kept)geometry?.dispose();}
}
function safe(callback:()=>boolean) {try{return callback()===true;}catch{return false;}}
