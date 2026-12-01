import type {Camera, WebGLRenderer} from 'three';
import {Group, Mesh} from 'three';
import {unpackGzip} from '../../sim/compression.ts';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import type {HarbourOwner} from './geometry.ts';
import {submitHarbourFrame} from './submission.ts';
type Lease=NonNullable<Awaited<ReturnType<typeof import('./geometry.ts')['prepareHarbour']>>>;
type Permit=()=>boolean;
type Art={owner:HarbourOwner;lease:Lease;linked:()=>boolean;camera:Camera;renderer:WebGLRenderer};
const bytes=540930, transferBytes=48893;
const transferDigest='bc01fd24175febbd4e20a2b68678b0f34602fbfdb3198ea3d645894ddaedfe9b';
async function exactTransfer(v:ArrayBuffer){
 if(v.byteLength===bytes)return new Uint8Array(v); // exact unpacked hash is proved in the geometry lease.
 if(v.byteLength!==transferBytes)return;
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),b=>b.toString(16).padStart(2,'0')).join('');
 if(sha!==transferDigest)return;
 const a=await unpackGzip(v);
 return a.byteLength===bytes?new Uint8Array(a):undefined;
}
/** Prepared during eligible Dispatch only. Late, incomplete or unsupported
 * assets leave the original owner visible. Never performs GL readbacks. */
export class SourisHarbourSession<Flight extends object>{
 private serial=0;
 private pending?:AbortController;
 private ready?:Art;
 private active?:Art&{flight:Flight};
 private blocked=false;
 private paint=false;
 private failsafe=false;
 wait(ok:Permit,owner:HarbourOwner|undefined,renderer:WebGLRenderer,camera:Camera){
  if(!ok()){this.reset();return;}
  if(this.ready){
   const q=this.ready;
   if(!q.lease.current()||!q.linked()){this.reset();return;}
   this.paint=true;
   return;
  }
  if(this.blocked||this.pending||this.active||!owner?.mesh.geometry.boundingSphere)return;
  const {mesh,scene}=owner;
  if(!owner.current()||mesh.geometry.getAttribute('position')?.count!==13953||
     mesh.geometry.getAttribute('facadeStyle')?.getX(1989)!==87)return;
  const ctrl=new AbortController();this.pending=ctrl;
  const ticket=++this.serial;
  const current=()=>this.serial===ticket&&owner.current();
  void (async()=>{
   const [a,u]=await Promise.all([import('./geometry.ts'),import('./facades.bin.gz?url')]);
   if(!ok()||!current()||ctrl.signal.aborted)return;
   const res=await fetch(u.default,{signal:ctrl.signal,credentials:'same-origin'});
   if(!res.ok)return;
   const size=res.headers.get('content-length');
   if(size!==null&&![transferBytes,bytes].includes(Number(size)))return;
   const body=await exactTransfer(await res.arrayBuffer());
   if(!body||!ok()||!current()||ctrl.signal.aborted)return;
   const lease=await a.prepareHarbour({...owner,current},body);
   if(!lease)return;
   let accepted=false;
   const bench=new Group(),sample=new Mesh(lease.geometry,lease.material);
   sample.frustumCulled=false;bench.add(sample);
   try{
    if(!ok()||!lease.current())return;
    const ready=await olearyLinkPrograms(renderer,camera,scene,1,false,14000)(bench,ctrl.signal);
    const gl=renderer.getContext();
    const at=()=>((renderer.properties.get(lease.material) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program);
    const program=at();
    const linked=()=>!!ready&&ready()&&!!program&&!gl.isContextLost()&&at()===program;
    if(!ok()||!lease.current()||!linked()||!program||
     !gl.getProgramParameter(program,gl.LINK_STATUS)||gl.getAttribLocation(program,'homeFinish')<0)return;
    this.ready={owner,lease,linked,camera,renderer};
    accepted=true;
   }finally{bench.clear();if(!accepted)lease.dispose();}
  })().catch(()=>{}).finally(()=>{
   if(this.pending===ctrl){
    this.pending=undefined;
    if(!this.ready)this.blocked=true;
   }
  });
 }
 start(trusted:boolean,ok:Permit){
  const q=this.ready;
  if(!trusted||!ok()||!this.paint||!q||!q.linked()||!q.lease.current()||!q.lease.exact()){
   this.reset(true);return;
  }
  this.ready=undefined;
  const serial=this.serial;
  return (flight:Flight)=>{
   if(this.serial!==serial||!q.lease.current()){q.lease.dispose();return;}
   this.blocked=true;
   this.active={...q,flight};
  };
 }
 get prepared(){return this.paint&&!!this.ready&&this.ready.lease.current()&&this.ready.linked();}
 get inFlight(){return !!this.active;}
 draw(flight:Flight,ok:Permit,original:()=>void){
  const q=this.active;
  if(!q){original();return;}
  if(this.failsafe){original();return;}
  if(flight!==q.flight||!ok()||!q.linked()||!q.lease.current()){
   this.reset(true);original();return;
  }
  const {mesh,scene}=q.owner,a=q.lease;
  try{
   this.failsafe=true;
   submitHarbourFrame({renderer:q.renderer,camera:q.camera,scene,mesh,
    old:a.old,donor:a.donor,geometry:a.geometry,material:a.material},
    ()=>q.linked()&&a.submitting(),original);
  }catch(error){this.reset(true);throw error;}finally{this.failsafe=false;}
 }
 reset(block=false){
  ++this.serial;
  this.pending?.abort();this.pending=undefined;
  this.ready?.lease.dispose();this.active?.lease.dispose();
  this.ready=undefined;this.active=undefined;this.paint=false;this.blocked=block;
 }
}
