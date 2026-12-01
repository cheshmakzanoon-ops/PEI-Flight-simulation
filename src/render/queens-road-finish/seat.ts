import type {PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import type {QueensApronSeat} from '../queens-parking-apron/seat.ts';
import {prepareQueensQuietRoad,type QueensQuietRoadSource,type QuietRoadAdapter} from './actor.ts';

type Frame={permitted:boolean;dispatch:boolean;strength:number;clock:number};
type Config=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;apron?:QueensApronSeat;
 frame:()=>Frame;source:()=>QueensQuietRoadSource|undefined;
}>;

/** Keep the original renderer route authoritative when the local finish is unavailable. */
export class QueensQuietRoadSeat{
 private actor?:QuietRoadAdapter;
 private waiting?:AbortController;
 private tried?:QueensQuietRoadSource['mesh'];
 private retry=0;
 private arrived=-Infinity;
 private dead=false;
 private readonly config:Config;
 private readonly prepare:typeof prepareQueensQuietRoad;
 constructor(config:Config,prepare=prepareQueensQuietRoad){this.config=config;this.prepare=prepare;}
 private clear(){
  this.waiting?.abort();this.waiting=undefined;
  this.actor?.dispose();this.actor=undefined;this.tried=undefined;
  this.retry=0;this.arrived=-Infinity;
 }
 dispose(){this.dead=true;this.clear();}
 private warm(){
  const a=this.config.source();
  if(this.dead||!a||this.waiting||a.mesh===this.tried&&performance.now()<this.retry)return;
  this.tried=a.mesh;this.retry=performance.now()+3500;
  const controller=this.waiting=new AbortController(),{renderer,scene,camera,apron,frame}=this.config;
  const allowed=()=>!this.dead&&!controller.signal.aborted&&frame().permitted;
  void this.prepare({renderer,scene,camera,apron,source:a,signal:controller.signal,allowed}).then(x=>{
   if(x&&allowed()&&controller===this.waiting){
    this.actor=x;const f=frame();this.arrived=f.dispatch?-Infinity:f.clock;
   }else x?.dispose();
  }).catch(()=>{/* Local material failure never breaks world or flight. */}).finally(()=>{
   if(controller===this.waiting)this.waiting=undefined;
  });
 }
 paint(inner:()=>void){
  const original=()=>this.config.apron?this.config.apron.paint(inner):inner();
  const f=this.config.frame();
  if(this.dead||!f.permitted){this.clear();original();return;}
  const a=this.actor;
  if(!a?.live()){
   a?.dispose();this.actor=undefined;original();this.warm();return;
  }
  if(f.dispatch){this.arrived=-Infinity;original();return;}
  if(!(f.strength>0)){original();return;}
  const u=Math.max(0,Math.min(1,(f.clock-this.arrived)/.75));
  const gain=Math.min(1,f.strength)*u*u*(3-2*u);
  if(gain>0)a.paint(inner,gain);else original();
 }
}
