import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import {prepareBlock,type Candidate,type Source} from './lease.ts';
import {lendBlock,type PaintSlot,type PublishedPeers} from './lender.ts';
type Build=typeof prepareBlock;
type Time=ReturnType<typeof setTimeout>;
type Job={source:Source;abort:AbortController;work?:Candidate;timer?:Time;latched:boolean};
const yes=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
/** Entirely optional, per ordinary Dispatch. It never changes existing /264,
 * road, input, rendering mode, initial stock geometry or UI readiness. */
export class SummersideBlock<F extends object>{
 private job?:Job;
 private flight?:F;
 private tried=false;
 private readonly r:WebGLRenderer;
 private readonly scene:Scene;
 private readonly camera:PerspectiveCamera;
 private readonly supported:()=>boolean;
 private readonly make:Build;
 constructor(r:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,supported:()=>boolean,make:Build=prepareBlock){
  this.r=r;this.scene=scene;this.camera=camera;this.supported=supported;this.make=make;
 }
 private close(j:Job){
  if(j.timer!==undefined){clearTimeout(j.timer);j.timer=undefined;}
  j.abort.abort();
  j.work?.dispose();
  if(this.job===j){this.job=undefined;this.flight=undefined;}
 }
 reset(retry=true){
  if(this.job)this.close(this.job);
  this.tried=!retry;
 }
 /** Calling this only after the original finished Dispatch paint ensures
  * the old /264 renderer/program choice was already independently ready. */
 afterDispatch(s:Source|undefined,publishedReady:boolean,painted:boolean){
  const j=this.job;
  if(this.flight)return;
  if(!yes(this.supported)||!s?.current()){
   if(j)this.reset(false);
   return;
  }
  if(j){
   if(j.source.mesh!==s.mesh||j.source.wire!==s.wire||j.work&&!j.work.readyNow())this.reset(false);
   return;
  }
  if(this.tried||!publishedReady||!painted)return;
  this.tried=true;
  const work:Job={source:s,abort:new AbortController(),latched:false};
  this.job=work;
  work.timer=setTimeout(()=>{if(this.job===work)this.close(work);},12000);
  const allowed=()=>this.job===work&&!work.abort.signal.aborted&&yes(this.supported);
  void this.make({renderer:this.r,scene:this.scene,camera:this.camera,source:s,signal:work.abort.signal,allowed}).then(candidate=>{
   if(!candidate||!allowed()||!s.current()||work.latched||this.flight){
    candidate?.dispose();this.close(work);return;
   }
   clearTimeout(work.timer);work.timer=undefined;
   work.work=candidate;
  }).catch(()=>this.close(work));
 }
 begin(ordinary:boolean,legacyReady:boolean){
  const job=this.job,candidate=job?.work;
  if(!ordinary||!legacyReady||!job||!candidate||job.latched||this.flight||!yes(this.supported)||!candidate.readyNow()){
   this.reset(false);return;
  }
  job.latched=true;
  return (flight:F)=>{
   if(this.job===job&&job.latched&&!this.flight&&candidate.readyNow()&&yes(this.supported))this.flight=flight;
   else if(this.job===job)this.reset(false);
  };
 }
 painter(f:F,legacyAlive:boolean,peers:()=>PublishedPeers|undefined):PaintSlot|undefined{
  const job=this.job,a=job?.work;
  if(!this.flight||!job||!a)return;
  if(this.flight!==f||!legacyAlive||!yes(this.supported)||!a.readyNow()){this.reset(false);return;}
  return (m,b)=>{
   if(this.flight!==f||this.job!==job||!yes(this.supported)||!a.readyNow()){b();return;}
   let receiver;
   try{receiver=peers();}catch{/* independent optional rejection */}
   if(!receiver){
    // This is inside the independent already-mounted /264 callback. A lost
    // current receiver retires only this extra optional lease; older top-only
    // approach frames do not enter here at all.
    if(this.job===job)this.reset(false);
    b();return;
   }
   const state=lendBlock(this.r,this.scene,this.camera,a,m,receiver,b);
   if(state==='ordinary'&&this.job===job)this.reset(false);
  };
 }
}
