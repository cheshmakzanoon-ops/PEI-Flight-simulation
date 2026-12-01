import type {BufferGeometry,Mesh} from 'three';
import type {RoadsidePaint} from '../../souris-harbour-roadside/roadside-frame.ts';
import {safe,stillQueuedAfterRoad,submitJunctionMaterial} from './sorted.ts';
import type {Artwork,Context,JoinedRoad,Load,Peers,RoadRoofChoice} from './native.types.ts';
type Stage={source:JoinedRoad;peers:Peers;roofOld:BufferGeometry;groundOld:BufferGeometry;ctx:Context;
 dispatch:()=>boolean;during?:()=>boolean;phase:'dispatch'|'ticket'|'flight'|'closed';a?:Artwork};
type Eligibility=()=>boolean;
const getIf=<T>(f:()=>T)=>{try{return f();}catch{return undefined;}};
const dispose=(a:Artwork|undefined)=>{try{a?.dispose();}catch{/* optional cleanup never masks the original render error */}};
const match=(a:JoinedRoad|undefined,b:JoinedRoad)=>a?.owner===b.owner&&a.joined===b.joined;
const samePeers=(a:Peers|undefined,b:Peers)=>!!a&&a.roof.mesh===b.roof.mesh&&a.roof.scene===b.roof.scene&&a.roof.prefix===b.roof.prefix&&a.roof.donor===b.roof.donor&&
 a.ground.mesh===b.ground.mesh&&a.ground.stock===b.ground.stock;
const originalRoad=(q:Stage)=>q.source.owner.current()&&q.peers.roof.current()&&
 q.peers.ground.mesh.geometry===q.groundOld&&q.peers.ground.mesh.material===q.peers.ground.stock;
const base=(q:Stage)=>originalRoad(q)&&q.peers.roof.mesh.geometry===q.roofOld;
export class SourisJunctionPavement<Flight extends object>{
 private gate=0;
 private busy=false;
 private tried=false;
 private cold?:AbortController;
 private ready?:Stage;
 private ticket?:Stage;
 private taking?:{q:Stage;flight:Flight};
 private pendingFree?:Artwork;
 private readonly load:Load;
 private readonly queued:typeof stillQueuedAfterRoad;
 constructor(load:Load=()=>import('./prepare.ts'),queued=stillQueuedAfterRoad){this.load=load;this.queued=queued;}
 wait(ok:Eligibility,get:()=>JoinedRoad|undefined,owners:()=>Peers|undefined,ctx:Context){
  if(!safe(ok)){this.reset();return;}
  if(this.ready){
   const p=this.ready;
   if(!safe(p.dispatch)||!p.a||!safe(p.a.still)||!safe(p.a.linked)||!safe(p.a.roofPrefix))this.reset(true);
   return;
  }
  if(this.tried||this.cold||this.ticket||this.taking)return;
  const source=getIf(get),peers=getIf(owners);
  if(!source||!peers||peers.roof.scene!==ctx.scene)return;
  const serial=++this.gate,controller=new AbortController();
  this.cold=controller;this.tried=true;
  const owned=()=>serial===this.gate&&!controller.signal.aborted&&p.phase!=='closed';
  const p:Stage={source,peers,ctx,roofOld:peers.roof.mesh.geometry,groundOld:peers.ground.mesh.geometry,phase:'dispatch',
   dispatch:()=>owned()&&ok()&&match(get(),source)&&samePeers(owners(),peers)&&base(p)};
  const registered=()=>owned()&&(p.phase==='dispatch'?p.dispatch():(safe(()=>p.phase==='ticket'?base(p):originalRoad(p))||!!p.during&&safe(p.during)));
  void (async()=>{
   if(!safe(p.dispatch))return;
   const m=await this.load();if(!safe(p.dispatch))return;
   const a=await m.prepare(ctx,source,registered,controller.signal,peers.roof);
   if(!a)return;
   let keep=false;
   try{
    if(!safe(p.dispatch)||!safe(a.still)||!safe(a.linked)||!safe(a.roofPrefix)||a.gain.value!==0)return;
    p.a=a;this.ready=p;keep=true;
   }finally{if(!keep)dispose(a);}
  })().catch(()=>{}).finally(()=>{if(this.cold===controller)this.cold=undefined;});
 }
 /** This optional ticket cannot affect ordinary Start, road geometry, or
  * whether existing roof or ground owners are admitted. */
 begin(yes:boolean,ok:Eligibility,joined:JoinedRoad|undefined){
  const p=this.ready;
  if(!yes||!safe(ok)||!p?.a||!match(joined,p.source)||!safe(p.dispatch)||!safe(p.a.linked)||!safe(p.a.still)||!safe(p.a.roofPrefix)){
   this.reset(true);return;
  }
  this.ready=undefined;this.ticket=p;p.phase='ticket';this.tried=true;
  const gate=this.gate;
  return (flight:Flight)=>{
   if(gate!==this.gate||this.ticket!==p)return;
   this.ticket=undefined;
   if(!safe(()=>base(p))){this.retire(p);return;}
   p.phase='flight';this.taking={q:p,flight};
  };
 }
 /** Called only around the existing once-per-frame joined branch. The
  * paired roof must be mounted and scheduled later; the canonical signed
  * ground must already have been submitted by its own unchanged hook. */
 paint(f:Flight,source:JoinedRoad,ok:Eligibility,roof:()=>RoadRoofChoice|undefined,
  ground:()=>Mesh|undefined,original:()=>void,rail?:RoadsidePaint){
  const a=this.taking,p=a?.q;
  if(!a||!p?.a||this.busy){original();return;}
  const m=p.a;
  if(a.flight!==f||!match(source,p.source)||!safe(ok)||!safe(()=>originalRoad(p))||!safe(m.linked)||!safe(m.still)||!safe(m.roofPrefix)){
   this.reset(true);original();return;
  }
  const choice=()=>{
   if(this.taking!==a||p.phase!=='flight'||!ok()||ground()!==p.peers.ground.mesh||!p.peers.roof.current()||!m.roofPrefix()||
    p.peers.ground.mesh.geometry!==p.groundOld||p.peers.ground.mesh.material!==p.peers.ground.stock||
    source.owner.mesh.geometry!==source.joined||source.owner.mesh.material!==source.owner.material)return;
   const r=roof(),s=p.peers.roof;
   if(!r||r.mesh!==s.mesh||r.scene!==s.scene||r.prefix!==s.prefix||r.donor!==s.donor||
     r.mesh.geometry!==r.geometry||r.mesh.material!==r.donor||
     (r.branch==='published'?r.geometry!==r.prefix:r.branch!=='above-grade'||r.geometry===r.prefix)||!r.live())return;
   return r;
  };
  p.during=()=>!!choice();this.busy=true;
  let used=false;
  try{used=submitJunctionMaterial(p.ctx,source,m,()=>{
   const r=choice();return !!r&&m.linked()&&this.queued(p.ctx,source,r);
  },original,rail?{
   before:()=>m.gain.value===1?rail.before('road',{...p.ctx,flight:f,mesh:source.owner.mesh,geometry:source.joined,
    current:()=>!!choice()&&m.linked()&&m.currentDraw()}):rail.disturb(),
   disturb:()=>rail.disturb(),
  }:undefined);}
  finally{
   p.during=undefined;this.busy=false;
   const retired=this.pendingFree;this.pendingFree=undefined;dispose(retired);
   if(!used)this.reset(true);
  }
 }
 reset(block=false){
  this.gate++;this.cold?.abort();this.cold=undefined;this.tried=block;
  if(this.ready)this.retire(this.ready);
  if(this.ticket)this.retire(this.ticket);
  if(this.taking)this.retire(this.taking.q);
  this.ready=undefined;this.ticket=undefined;this.taking=undefined;
 }
 private retire(p:Stage){
  if(p.phase==='closed')return;
  p.phase='closed';p.during=undefined;
  if(this.busy)this.pendingFree=p.a;else dispose(p.a);
 }
}
