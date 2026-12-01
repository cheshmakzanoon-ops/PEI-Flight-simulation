import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import {prepareBlock,prepareExtendedBlock,readBlockAsset,type Candidate,type Source} from './lease.ts';
import {lendBlock,type PaintSlot,type PublishedPeers} from './lender.ts';
import {reviewedWaterfrontRecesses} from './review.ts';
type Build=typeof prepareBlock;
const prepareExtension:Build=(args,read=readBlockAsset)=>prepareExtendedBlock(args,read,async signal=>{
 if(signal.aborted)return;
 const {waterfront148}=await import('./authored148.ts');
 return waterfront148(signal);
});
type Time=ReturnType<typeof setTimeout>;
type Job={source:Source;abort:AbortController;work?:Candidate;extensionAbort?:AbortController;
 extension?:Candidate;timer?:Time;latched:boolean};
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
 private readonly makeExtension?:Build;
 constructor(r:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,supported:()=>boolean,make:Build=prepareBlock,
  makeExtension:Build|undefined=make===prepareBlock&&reviewedWaterfrontRecesses?prepareExtension:undefined){
  this.r=r;this.scene=scene;this.camera=camera;this.supported=supported;this.make=make;this.makeExtension=makeExtension;
 }
 private close(j:Job){
  if(j.timer!==undefined){clearTimeout(j.timer);j.timer=undefined;}
  j.abort.abort();
  j.extensionAbort?.abort();
  j.work?.dispose();
  j.extension?.dispose();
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
  const args={renderer:this.r,scene:this.scene,camera:this.camera,source:s,signal:work.abort.signal,allowed};
  // Share the original request. Its owner and readiness are never handed to
  // optional art. A deadline or a true Begin can cancel only the extension.
  let intake:ReturnType<typeof readBlockAsset>|undefined;
  const readBase=()=>intake??=readBlockAsset(work.abort.signal);
  void this.make(args,readBase).then(candidate=>{
   if(!candidate||!allowed()||!s.current()||work.latched||this.flight){
    candidate?.dispose();this.close(work);return;
   }
   clearTimeout(work.timer);work.timer=undefined;
   work.work=candidate;
  }).catch(()=>{if(this.job===work&&!work.latched)this.close(work);});
  if(this.makeExtension){
   const extension=work.extensionAbort=new AbortController();
   const valid=()=>allowed()&&!extension.signal.aborted;
   void this.makeExtension({...args,signal:extension.signal,allowed:valid},readBase).then(candidate=>{
    if(!candidate)return;
    if(!valid()||!s.current()||work.latched||this.flight)candidate.dispose();
    else work.extension=candidate;
   }).catch(()=>{ /* The original art is independently available. */ });
  }
 }
 begin(ordinary:boolean,legacyReady:boolean){
  const job=this.job,base=job?.work;
  if(!ordinary||!legacyReady||!job||!base||job.latched||this.flight||!yes(this.supported)||!base.readyNow()){
   this.reset(false);return;
  }
  const extra=job.extension;
  const candidate=extra&&yes(extra.readyNow)?extra:base;
  job.latched=true;
  job.extension=undefined;
  if(candidate===base){
   job.extensionAbort?.abort();extra?.dispose();
  }else{
   base.dispose();job.work=candidate;
  }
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
