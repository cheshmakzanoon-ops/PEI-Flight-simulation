/** Scene-independent lease for a later, separately qualified playable preview.
 * Main flight code must explicitly own both release policy and camera/terrain
 * admission. No constructor hook and no frame or input integration here. */
import type {BufferGeometry,Material,Mesh} from 'three';
import {prepareOptionalBelvedere,type Owned,type Ready} from './road-join-adapter.ts';

type Lease = Readonly<{owner:Mesh<BufferGeometry,Material>;original:BufferGeometry;candidate:BufferGeometry;
     input:Owned;liveEpoch:()=>boolean}>;
type Pending = Readonly<{generation:number;input:Owned;original:BufferGeometry;ready:Ready}>;
export class BelvedereTrial {
 private generation=0;
 private pending?:Pending;
 private mounted?:Lease;
 private lastReason='stock';
 get state():Readonly<{mode:'stock'|'ready'|'mounted';reason:string}>{
  return {mode:this.mounted?'mounted':this.pending?'ready':'stock',reason:this.lastReason};
 }
 // Initiate only from preflight/idle. This is never a render or update callback.
 async stage(input:Owned,bytes:Uint8Array){
  this.clear('superseded');const generation=this.generation;
  const original=input.road.geometry,result=await prepareOptionalBelvedere(input,bytes);
  if(generation!==this.generation){
   if(result.state==='ready')result.geometry.dispose();
   return false;
  }
  if(result.state==='stock'){this.lastReason=result.reason;return false;}
  this.pending={generation,input,original,ready:result};this.lastReason='verified detached';
  return true;
 }
 // Deliberately takes an explicit, separately verified owner/phase lease.
 // A complete byte canary is evaluated once here, never in each update.
 enter(liveEpoch:()=>boolean){
  const p=this.pending;
  if(!p||p.generation!==this.generation)return false;
  const {input,ready,original}=p;
  if(!allows(liveEpoch)||!ready.sourceGuard()){this.clear('owner/cohort lost before enter');return false;}
  const owner=input.road;
  this.pending=undefined;owner.geometry=ready.geometry;
  this.mounted={owner,original,candidate:ready.geometry,input,liveEpoch};
  this.lastReason='local replacement';return true;
 }
 // Accept an existing monotone current owner tuple/epoch, not mere distance.
 // This function is O(1), and never requests or reads large byte arrays.
 validate(){
  const s=this.mounted;
  if(!s)return false;
  if(s.owner.geometry!==s.candidate||!s.owner.visible||s.input.scene.overrideMaterial||!allows(s.liveEpoch)){
   this.clear('owner/cohort changed');return false;
  }
  return true;
 }
 clear(why='released'){
  this.generation++;
  const p=this.pending,s=this.mounted;
  this.pending=undefined;this.mounted=undefined;this.lastReason=why;
  p?.ready.geometry.dispose();
  if(s){
   if(s.owner.geometry===s.candidate)s.owner.geometry=s.original;
   s.candidate.dispose();
  }
 }
}
function allows(p:()=>boolean){try{return p()===true;}catch{return false;}}
