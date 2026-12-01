/** Prospective detached aggregate. Preparing it will not modify scene state. */
import {BufferAttribute,Mesh,Scene,ShaderMaterial}from 'three';
import {PIN}from './signed-slot.mjs';
import {prepareDetachedWall}from './bare-wall-actor.mjs';
import {prepareExactSide4Remainder}from './exact-remainder.mjs';
import {makeSide4DrawLease}from './detached-side4-slot.mjs';
const read=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const packHash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(a))),x=>x.toString(16).padStart(2,'0')).join('');
export async function prepareSide4ForVerifiedOwner(offer,scene,frameAllowed,hash=packHash,wantWideRoof=false){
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
  let retired=false,drawing=false,disposed=false,roofSealed=false,roofOn=false,roofFork;
  // This optional work cannot delay or displace the already verified wall.
  // A normal Begin only sees what was ready before that exact click.
  if(wantWideRoof)void import('./roof-fork.ts')
   .then(m=>still()&&!retired&&!roofSealed?m.prepareExactRoofFork(remainder.geometry,material,offer.wire):undefined)
   .then(candidate=>{
    if(!candidate)return;
    if(retired||roofSealed||!still()){candidate.dispose();return;}
    roofFork=candidate;
   }).catch(()=>{});
  const release=()=>{if(disposed)return;disposed=true;roofFork?.dispose();remainder.dispose();artist.dispose();};
  // Hand out identity only during original, unmounted preparation. The
  // borrower never owns/disposes this geometry or drives the old paint.
  const ready=()=>!retired&&!drawing&&still()&&remainder.still();
  const westBorrow=Object.freeze({owner:q,geometry:remainder.geometry,still:ready});
  return {borrowNarrowRemainder:()=>!wantWideRoof&&!roofSealed&&ready()?westBorrow:undefined,
   sealRoof(){
    if(roofSealed||retired)return;
    roofSealed=true;roofOn=roofFork?.valid()===true;
    if(!roofOn){roofFork?.dispose();roofFork=undefined;}
   },
   ready,
   draw:paint=>{
    if(drawing)throw Error('reentrant assembled wall');
    if(retired){paint();return false;}
    drawing=true;
    try{return lease.draw(()=>{
     if(!roofOn||!roofFork){paint();return;}
     if(!roofFork.use(q,paint,1)){roofOn=false;roofFork.dispose();roofFork=undefined;}
    });}
    finally{drawing=false;if(retired)release();}
   },
   retire(){if(retired)return;retired=true;lease.retire();if(!drawing)release();},
   report:artist.report};
 }finally{
  if(!lease){remainder?.dispose();artist?.dispose();}
 }
}

export const prepareSide4WithOptionalWideRoof=(offer,scene,frameAllowed,wantRoof)=>
 prepareSide4ForVerifiedOwner(offer,scene,frameAllowed,packHash,wantRoof);
