/** Companion texture for a verified original Souris N112 tile. The
 * caller still owns route, terrain epoch, shaders and roof eligibility. */
import {Group,Mesh,type Camera,type Scene,type WebGLRenderer} from 'three';
import {terrainAuth, type OriginalSourisGround, type resolveSourisContact} from './owner.ts';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import {submitSourisGroundFrame} from './submission.ts';
import type {RoadsidePaint} from '../souris-harbour-roadside/roadside-frame.ts';
import {StableDispatchOwner,holdsDispatchAttempt} from '../souris-harbour/dispatch-owner.ts';
type Lease=NonNullable<Awaited<ReturnType<typeof resolveSourisContact>>>;
type Ready={lease:Lease;renderer:WebGLRenderer;camera:Camera;linked:()=>boolean};
type Permit=()=>boolean;
export const signedSourisGround=(g:{elevation?:string;cover?:string})=>g.elevation===terrainAuth.elevation&&g.cover===terrainAuth.cover;
export class SourisContactSession<Flight extends object>{
 private pending?:AbortController;
 private ready?:Ready;
 private active?:Ready&{motion:Flight};
 private fence=0;
 private blocked=false;
 private submitted?:Ready;
 private ownerHistory=new StableDispatchOwner();
 wait(prepare:Permit,owner:()=>OriginalSourisGround|undefined,scene:Scene,camera:Camera,renderer:WebGLRenderer){
  if(!prepare()){this.reset();return;}
  if(this.ready){
   if(!this.ready.lease.current()||!this.ready.linked())this.reset();
   return;
  }
  if(this.pending||this.active||this.blocked)return;
  const o=owner();
  if(!o){this.ownerHistory.clear();return;}
  const geometry=o.mesh.geometry;
  if(!this.ownerHistory.see(o.mesh,geometry,o.stock,renderer.info.render.frame))return;
  const controller=new AbortController(),gen=++this.fence;
  this.pending=controller;
  const valid=()=>{
   const now=owner();
   return !controller.signal.aborted&&gen===this.fence&&prepare()&&now?.mesh===o.mesh&&now.stock===o.stock&&o.mesh.geometry===geometry;
  };
  let failed=false;
  void (async()=>{
   const [{resolveSourisContact},asset]=await Promise.all([import('./owner.ts'),import('./harbour-contact.rg.gz?url')]);
   if(!valid())return;
   const r=await fetch(asset.default,{signal:controller.signal,credentials:'same-origin'});
   if(!valid())return;
   const reported=r.headers.get('content-length');
   if(!r.ok||reported!==null&&reported!=='4822'){failed=true;return;}
   const bytes=new Uint8Array(await r.arrayBuffer());
   if(!valid())return;
   if(bytes.length!==4822){failed=true;return;}
   const lease=await resolveSourisContact(o,scene,owner,bytes);
   if(!lease){failed=valid();return;}
   const g=new Group(),m=new Mesh(lease.geometry,lease.material);
   m.frustumCulled=false;g.add(m);
   let kept=false;
   try{
    if(!valid()||!lease.current())return;
    const proof=await olearyLinkPrograms(renderer,camera,scene,1,false,17500)(g,controller.signal);
    if(!valid()||!lease.current())return;
    if(!proof?.()){failed=true;return;}
    this.ready={lease,renderer,camera,linked:proof};kept=true;
   }finally{g.clear();if(!kept)lease.dispose();}
  })().catch(()=>{failed=valid();}).finally(()=>{
   if(this.pending===controller){
    this.pending=undefined;
    if(!this.ready){this.blocked=holdsDispatchAttempt(valid(),failed);this.ownerHistory.clear();}
   }
  });
 }
 /** Existing signed contact must have returned from its own sorted draw. */
 get submittedReceiver(){return this.submitted?.lease.receiver;}
 get reliefReady(){return this.ready?.linked()===true&&this.ready.lease.current();}
 get reliefAlive(){return this.active?.linked()===true&&this.active.lease.current();}
 start(yes:boolean,permit:Permit){
  const q=this.ready,gen=this.fence;
  if(!yes||!permit()||!q?.linked()||!q.lease.exact()){this.reset(true);return;}
  this.ready=undefined;
  return(motion:Flight)=>{
   if(gen!==this.fence||!q.lease.current()){q.lease.dispose();return;}
   this.blocked=true;this.active={...q,motion};
  };
 }
 roadsideSource(motion:Flight){
  const a=this.active;
  if(a?.motion===motion&&a.linked()&&a.lease.current())return {mesh:a.lease.receiver,geometry:a.lease.geometry};
 }
 draw(motion:Flight,permit:Permit,body:()=>void,rail?:RoadsidePaint){
  const a=this.active;
  if(!a){body();return;}
  const current=()=>this.active===a&&a.motion===motion&&a.linked()&&a.lease.current()&&permit();
  if(!current()){this.reset(true);body();return;}
  const k=a.lease;
  try{
   if(!submitSourisGroundFrame({renderer:a.renderer,camera:a.camera,scene:k.scene,mesh:k.receiver,geometry:k.geometry,
      stock:k.stock,art:k.material,live:current,gain:b=>k.set(b),submitted:()=>{this.submitted=a;},
      returned:rail?{
       before:()=>k.material.uniforms.harbourContactGain?.value===1?
        rail.before('ground',{renderer:a.renderer,camera:a.camera,scene:k.scene,flight:motion,mesh:k.receiver,geometry:k.geometry,
         current:()=>this.submitted===a&&current()}):rail.disturb(),
       disturb:()=>rail.disturb(),
      }:undefined},body))this.reset(true);
  }finally{if(this.submitted===a)this.submitted=undefined;}
 }
 reset(block=false){
  this.submitted=undefined;this.fence++;this.ownerHistory.clear();this.pending?.abort();this.pending=undefined;
  this.ready?.lease.dispose();this.active?.lease.dispose();this.ready=undefined;this.active=undefined;this.blocked=block;
 }
}
