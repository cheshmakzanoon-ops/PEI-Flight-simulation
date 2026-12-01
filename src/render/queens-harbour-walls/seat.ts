import type {BufferGeometry,Mesh,PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import {prepareQueensWallActor,type OriginalSortedForward} from './actor.ts';

type Actor=NonNullable<Awaited<ReturnType<typeof prepareQueensWallActor>>>;
type Source=Parameters<typeof prepareQueensWallActor>[0]['source'];
type Frame=Readonly<{mode:string;flight:object;dispatch:boolean;active:boolean;inRaster:boolean}>;
type Config=Readonly<{renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:()=>Source|undefined;
 frame:()=>Frame;prepare?:typeof prepareQueensWallActor;
 upgrade?:(o:Parameters<typeof prepareQueensWallActor>[0],front:Actor)=>Promise<Actor|undefined>}>;
/** The new walls borrow only the already-admitted Quartermaster draw, and never
 * delay or intercept the actual dispatch controls. Unknown state is stock. */
export class QueensWallSeat{
 private actor?:Actor;
 private upgrade?:Actor;
 private elected?:Actor;
 private upgradePending?:AbortController;
 private attemptedUpgrade=false;
 private pending?:AbortController;
 private attempted?:Source['mesh'];
 private flight?:object;
 private dispatched=false;
 private dead=false;
 private suppressed=true;
 private readonly q:Config;
 constructor(q:Config){this.q=q;}
 get phase(){return this.dead?'inactive':this.flight?'active':this.actor?.live()?'ready':this.pending?'waiting':this.attempted?'stock':'inactive';}
 private drop(){
  this.pending?.abort();this.pending=undefined;this.attempted=undefined;
  this.upgradePending?.abort();this.upgradePending=undefined;this.attemptedUpgrade=false;
  this.upgrade?.dispose();this.upgrade=undefined;this.elected=undefined;
  this.actor?.dispose();this.actor=undefined;
 }
 dispose(){this.dead=true;this.drop();this.flight=undefined;this.dispatched=false;this.suppressed=true;}
 private inspectUpgrade(front:Actor){
  const make=this.q.upgrade;
  if(!make||this.attemptedUpgrade||this.upgradePending||this.upgrade||!front.live())return;
  const s=this.q.source();if(!s)return;
  this.attemptedUpgrade=true;
  const c=this.upgradePending=new AbortController();
  const permit=()=>{
   const f=this.q.frame();
   return !this.dead&&!c.signal.aborted&&this.upgradePending===c&&this.actor===front&&front.live()&&
    this.dispatched&&!this.flight&&f.dispatch&&f.inRaster&&s.current();
  };
  void make({renderer:this.q.renderer,camera:this.q.camera,scene:this.q.scene,source:s,signal:c.signal,permit},front)
   .then(x=>{if(x&&permit())this.upgrade=x;else x?.dispose();})
   .catch(()=>{/* The signed original frontage remains ready. */})
   .finally(()=>{if(this.upgradePending===c)this.upgradePending=undefined;});
 }
 private inspect(){
  if(this.dead||this.pending)return;
  if(this.actor){this.inspectUpgrade(this.actor);return;}
  const a=this.q.source();
  if(!a||this.attempted===a.mesh)return;
  this.attempted=a.mesh;
  const c=this.pending=new AbortController();
  const permit=()=>{
   const s=this.q.frame();
   return !this.dead&&!c.signal.aborted&&this.pending===c&&s.dispatch&&s.inRaster&&
    this.dispatched&&!this.flight&&a.current();
  };
  void (this.q.prepare??prepareQueensWallActor)({renderer:this.q.renderer,camera:this.q.camera,scene:this.q.scene,
    source:a,signal:c.signal,permit}).then(x=>{
   if(x&&permit())this.actor=x;else x?.dispose();
  }).catch(()=>{/* The original source is always available. */}).finally(()=>{
   if(this.pending===c)this.pending=undefined;
  });
 }
 readonly cooperate=(original:Mesh,g:BufferGeometry,forward:OriginalSortedForward)=>
  !this.suppressed&&this.elected?.cooperate(original,g,forward)===true;
 paint(stock:()=>void){
  if(this.dead){stock();return;}
  const f=this.q.frame();
  if(f.mode==='dispatch'){
   if(!this.dispatched){this.drop();this.flight=undefined;this.dispatched=true;}
   stock();const after=this.q.frame();
   if(after.dispatch&&after.inRaster)this.inspect();
   return;
  }
  if(this.dispatched){
   this.dispatched=false;this.pending?.abort();this.pending=undefined;
   this.upgradePending?.abort();this.upgradePending=undefined;
   if(f.mode==='flight'&&f.active&&f.inRaster&&this.actor?.live()){
    this.flight=f.flight;this.elected=this.upgrade?.live()?this.upgrade:this.actor;
   }else {this.drop();this.flight=undefined;}
  }
  if(!f.active||this.flight!==f.flight){
   this.drop();this.flight=undefined;stock();return;
  }
  const a=this.elected;
  if(!f.inRaster||!a?.live()){stock();return;}
  const allowed=()=>{
   const now=this.q.frame();
   return !this.dead&&this.flight===f.flight&&this.elected===a&&now.flight===f.flight&&now.active&&now.inRaster;
  };
  this.suppressed=false;
  try{a.draw(allowed,stock);}
  finally{this.suppressed=true;}
 }
}
