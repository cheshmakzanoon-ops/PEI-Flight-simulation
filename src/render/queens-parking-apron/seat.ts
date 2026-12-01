import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import {prepareQueensApron,type ApronSource} from './apron.ts';
type Adapter=NonNullable<Awaited<ReturnType<typeof prepareQueensApron>>>;
type Frame={permitted:boolean;dispatch:boolean;strength:number;clock:number};
type Config={renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;
 frame:()=>Frame;source:()=>ApronSource|undefined};
export class QueensApronSeat{
 private readonly config:Config;
 private actor?:Adapter;
 private waiting?:AbortController;
 private tried?:ApronSource['mesh'];
 private retry=0;
 private arrived=-Infinity;
 private dead=false;
 constructor(config:Config){this.config=config;}
 private clear(){
  this.waiting?.abort();this.waiting=undefined;this.actor?.dispose();this.actor=undefined;
  this.tried=undefined;this.retry=0;this.arrived=-Infinity;
 }
 dispose(){this.dead=true;this.clear();}
 private prepare(){
  const a=this.config.source();
  if(!a||this.waiting||this.dead||a.mesh===this.tried&&performance.now()<this.retry)return;
  this.tried=a.mesh;this.retry=performance.now()+3500;
  const c=this.waiting=new AbortController();
  // Typed banks may arrive in either Dispatch or early normal flight; this
  // verifies the native owner without holding the normal Begin control.
  const allowed=()=>!this.dead&&!c.signal.aborted&&this.config.frame().permitted;
  void prepareQueensApron({renderer:this.config.renderer,scene:this.config.scene,camera:this.config.camera,source:a,
   signal:c.signal,allowed}).then(x=>{
   if(allowed()&&this.waiting===c){
    this.actor=x;const when=this.config.frame();this.arrived=when.dispatch?-Infinity:when.clock;
   }else x?.dispose();
  }).catch(()=>{/* unchanged mapped parking when qualification fails */}).finally(()=>{
   if(this.waiting===c)this.waiting=undefined;
  });
 }
 paint(original:()=>void){
  const f=this.config.frame();
  if(this.dead||!f.permitted){this.clear();original();return;}
  const a=this.actor;
  if(a?.live()){
   if(f.dispatch){this.arrived=-Infinity;original();return;}
   if(f.strength>0){
    const k=Math.max(0,Math.min(1,(f.clock-this.arrived)/.75));
    a.paint(original,f.strength*k*k*(3-2*k));return;
   }
   original();return;
  }
  if(a){a.dispose();this.actor=undefined;}
  original();this.prepare();
 }
}
