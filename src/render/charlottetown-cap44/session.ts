/** Optional weathered material on one signed original Charlottetown cap. */
import {Group,Mesh,type WebGLRenderer,type Camera} from 'three';
import type {Cap44Owner} from './owner.ts';
import type {resolveCap44} from './owner.ts';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import {submitCap44Frame} from './submission.ts';
type Lease=NonNullable<Awaited<ReturnType<typeof resolveCap44>>>;
type Ready={lease:Lease;camera:Camera;renderer:WebGLRenderer;linked:()=>boolean};
export const CAP44_ROUTE='harbour-low';
export const CAP44_P=Object.freeze([1.1885569095611572,0,0,0,0,2.0056896209716797,0,0,0,0,-1.0000004768371582,-1,0,0,-.1600000411272049,0]);
type Permit=()=>boolean;
export class CharlottetownCap44<Flight extends object>{
 private loading?:AbortController;
 private ready?:Ready;
 private active?:Ready&{flight:Flight};
 private blocked=false;
 private gen=0;
 wait(permit:Permit,owner:Cap44Owner|undefined,renderer:WebGLRenderer,camera:Camera){
  if(!permit()){this.reset();return;}
  if(this.ready){if(!this.ready.lease.current()||!this.ready.linked())this.reset();return;}
  if(this.blocked||this.loading||this.active||!owner?.alive()||owner.mesh.geometry.getAttribute('position')?.count!==79632)return;
  const ctrl=new AbortController(),gen=++this.gen;
  this.loading=ctrl;
  const valid=()=>!ctrl.signal.aborted&&this.gen===gen&&permit()&&owner.alive();
  void (async()=>{
   const [{resolveCap44},uri]=await Promise.all([import('./owner.ts'),import('./mineral-grey.rgba.gz?url')]);
   if(!valid())return;
   const v=await fetch(uri.default,{signal:ctrl.signal,credentials:'same-origin'});
   if(!v.ok||!valid())return;
   const reported=v.headers.get('content-length');
   if(reported!==null&&reported!=='27953')return;
   const bytes=new Uint8Array(await v.arrayBuffer());
   if(!valid()||bytes.length!==27953)return;
   const art=await resolveCap44(owner,bytes);
   if(!art)return;
   const projected=new Group(),m=new Mesh(art.geometry,art.material);
   m.frustumCulled=false;projected.add(m);
   let keep=false;
   try{
    if(!valid()||!art.current())return;
    const proof=await olearyLinkPrograms(renderer,camera,owner.scene,1,false,16500)(projected,ctrl.signal);
    if(!proof?.()||!valid()||!art.current())return;
    this.ready={lease:art,camera,renderer,linked:proof};keep=true;
   }finally{projected.clear();if(!keep)art.dispose();}
  })().catch(()=>{}).finally(()=>{
   if(this.loading===ctrl){this.loading=undefined;if(!this.ready)this.blocked=true;}
  });
 }
 start(trusted:boolean,permit:Permit){
  const q=this.ready,stamp=this.gen;
  if(!trusted||!permit()||!q?.linked()||!q.lease.exact()){this.reset(true);return;}
  this.ready=undefined;
  return (flight:Flight)=>{
   if(this.gen!==stamp||!q.lease.current()){q.lease.dispose();return;}
   this.active={...q,flight};this.blocked=true;
  };
 }
 draw(flight:Flight,permit:Permit,body:()=>void){
  const item=this.active;
  if(!item){body();return;}
  const current=()=>this.active===item&&item.flight===flight&&permit()&&item.linked()&&item.lease.current();
  if(!current()){this.reset(true);body();return;}
  const q=item.lease,o=q.o;
  if(!submitCap44Frame({renderer:item.renderer,camera:item.camera,scene:o.scene,mesh:o.mesh,geometry:q.geometry,
      stock:q.stock,art:q.material,live:current,gain:v=>q.set(v)},body))this.reset(true);
 }
 reset(block=false){
  this.gen++;this.loading?.abort();this.loading=undefined;
  this.active?.lease.dispose();this.ready?.lease.dispose();this.active=undefined;this.ready=undefined;this.blocked=block;
 }
}
