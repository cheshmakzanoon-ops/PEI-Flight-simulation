import type {JoinedRoad,RoadOwner as Owner} from './junction/native.types.ts';
import {prepareSourisCorner,SOURIS_JOIN_MATERIAL} from './geometry.ts';
type Prepared=NonNullable<Awaited<ReturnType<typeof prepareSourisCorner>>>;
type Lease={o:Owner,a:Prepared};
type Permit=()=>boolean;
/** One compiled ordinary render. The artwork can join only at the real Start;
 * no waits or substituted pose. Any scope loss or not-yet-ready boot is stock. */
export class SourisCornerSession<Flight extends object>{
 private turn=0;
 private draft?:Owner;
 private ready?:Lease;
 private active?:Lease&{flight:Flight};
 private attempted=false;
 wait(ok:Permit,get:()=>Owner|undefined){
  if(!ok())return this.reset();
  if(this.attempted||this.ready||this.active||this.draft)return;
  const o=get();if(!o||!o.current()||!o.geometry.boundingSphere)return;
  const turn=++this.turn;this.draft=o;
  const owns=()=>turn===this.turn&&o.current();
  return prepareSourisCorner(o.geometry,{sourceRoad:o.sourceRoad,material:SOURIS_JOIN_MATERIAL,
   translation:o.mesh.position.toArray(),current:owns}).then(value=>{
    if(!value){if(turn===this.turn)this.attempted=true;return;}
    if(!owns()||!ok()){value.dispose();return;}
    this.ready={o,a:value};
  }).catch(()=>{if(turn===this.turn)this.attempted=true}).finally(()=>{if(this.draft===o)this.draft=undefined;});
 }
 /** Read the already verified unmounted geometry; never create a new owner. */
 joinedSource():JoinedRoad|undefined{
  const q=this.ready;
  if(q?.a.current())return {owner:q.o,joined:q.a.geometry};
 }
 snapshot(approved:boolean,ok:Permit){
  const q=this.ready;
  this.attempted=true;
  if(!approved||!ok()||!q||!q.a.exact()||!q.a.current()){
   this.reset(true);return;
  }
  this.ready=undefined;
  return (flight:Flight)=>{if(this.attempted&&q.a.current())this.active={...q,flight};else q.a.dispose();};
 }
 roadsideSource(f:Flight){
  const q=this.active;
  if(q?.flight===f&&q.a.current()&&q.o.mesh.geometry===q.o.geometry&&q.o.mesh.material===q.o.material)
   return {mesh:q.o.mesh,geometry:q.a.geometry};
 }
 draw(f:Flight,ok:Permit,body:()=>void,coat?:(q:JoinedRoad,paint:()=>void)=>void){
  const q=this.active;
  if(!q){body();return;}
  if(f!==q.flight||!ok()||!q.a.current()||q.o.mesh.geometry!==q.o.geometry||
   q.o.mesh.material!==q.o.material){this.reset(true);body();return;}
  const original=q.o.geometry;
  const joined=()=>{
   try{q.o.mesh.geometry=q.a.geometry;body();}
   finally{
    if(q.o.mesh.geometry===q.a.geometry)q.o.mesh.geometry=original;
    else this.reset(true);
   }
  };
  if(coat)coat({owner:q.o,joined:q.a.geometry},joined);
  else joined();
 }
 reset(consumed=false){
  ++this.turn;
  this.ready?.a.dispose();this.active?.a.dispose();
  this.ready=undefined;this.active=undefined;this.draft=undefined;this.attempted=consumed;
 }
}
