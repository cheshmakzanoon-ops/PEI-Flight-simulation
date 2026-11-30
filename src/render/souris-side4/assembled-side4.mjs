/** Prospective detached aggregate. Preparing it will not modify scene state. */
import {BufferAttribute,Mesh,Scene,ShaderMaterial}from 'three';
import {PIN}from './signed-slot.mjs';
import {prepareDetachedWall}from './bare-wall-actor.mjs';
import {prepareExactSide4Remainder}from './exact-remainder.mjs';
import {makeSide4DrawLease}from './detached-side4-slot.mjs';
const read=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const packHash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(a))),x=>x.toString(16).padStart(2,'0')).join('');
export async function prepareSide4ForVerifiedOwner(offer,scene,frameAllowed,hash=packHash){
 if(!(scene instanceof Scene)||!(offer?.mesh instanceof Mesh)||typeof offer?.still!=='function'||
    !(offer.wire instanceof ArrayBuffer)||offer.wire.byteLength!==16254||typeof frameAllowed!=='function')return;
 const q=offer.mesh,g=q.geometry,material=q.material,world=q.matrixWorld.clone();
 if(q.parent!==scene||!q.visible||!(material instanceof ShaderMaterial)||g.index?.count!==PIN.indexCount||
    !offer.still()||scene.overrideMaterial)return;
 const attrs=[g.getAttribute('position'),g.getAttribute('topFlag'),g.index];
 if(!attrs.every(x=>x instanceof BufferAttribute))return;
 const identities=attrs.map(x=>[x.array,x.version]);
 const still=()=>offer.still()&&q.parent===scene&&q.visible&&q.geometry===g&&q.material===material&&
  q.matrixWorld.equals(world)&&!scene.overrideMaterial&&
  g.getAttribute('position')===attrs[0]&&g.getAttribute('topFlag')===attrs[1]&&g.index===attrs[2]&&
  attrs.every((a,i)=>a.array===identities[i][0]&&a.version===identities[i][1]);
 const wire=Uint8Array.from(new Uint8Array(offer.wire)), [position,roof,index]=attrs.map(x=>Uint8Array.from(read(x.array)));
 if(await hash(wire)!==PIN.wire||!still())return;
 // The original may continue streaming while the asset is compiled.
 // Pin both peer identity and old bytes before admission; no scene mutation.
 const body=[position,roof,index],sameBody=()=>attrs.every((a,i)=>read(a.array).every((v,j)=>v===body[i][j]));
 let remainder,artist,lease;
 try{
  remainder=await prepareExactSide4Remainder(g,a=>hash(read(a)));
  if(!remainder||!still()||!sameBody())return;
  artist=await prepareDetachedWall({position,roof,index},world,hash);
  if(!artist||!still()||!sameBody())return;
  lease=makeSide4DrawLease(scene,q,remainder,artist.mesh,()=>still()&&frameAllowed());
  if(!lease)return;
  let retired=false,drawing=false,disposed=false;
  const release=()=>{if(disposed)return;disposed=true;remainder.dispose();artist.dispose();};
  return {ready:()=>!retired&&!drawing&&still()&&remainder.still(),
   draw:paint=>{
    if(drawing)throw Error('reentrant assembled wall');
    if(retired){paint();return false;}
    drawing=true;try{return lease.draw(paint);}finally{drawing=false;if(retired)release();}
   },
   retire(){if(retired)return;retired=true;lease.retire();if(!drawing)release();},
   report:artist.report};
 }finally{
  if(!lease){remainder?.dispose();artist?.dispose();}
 }
}
