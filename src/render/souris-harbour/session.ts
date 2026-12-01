import type {Camera, WebGLRenderer} from 'three';
import {Group, Mesh} from 'three';
import {unpackGzip} from '../../sim/compression.ts';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import type {HarbourOwner} from './geometry.ts';
import type {detachedRoofCompose} from './compose-roof.ts';
import {submitHarbourFrame} from './submission.ts';
type Lease=NonNullable<Awaited<ReturnType<typeof import('./geometry.ts')['prepareHarbour']>>>;
type Permit=()=>boolean;
type Roof=NonNullable<Awaited<ReturnType<typeof detachedRoofCompose>>>;
type Art={owner:HarbourOwner;lease:Lease;linked:()=>boolean;camera:Camera;renderer:WebGLRenderer;
 roof?:{seat:Roof;linked:()=>boolean}};
const roofLength=73686,roofSHA='48d340e464bf04cc4f375f914cd78039fc26293d3bd3969903e81558ab543dda';
function disposeArt(a:Art|undefined){a?.roof?.seat.dispose();a?.lease.dispose();}
async function roofAsset(src:string,signal:AbortSignal){
 const r=await fetch(src,{signal,credentials:'same-origin'});
 if(!r.ok||signal.aborted)return;
 const transfer=await r.arrayBuffer();
 if(signal.aborted)return;
 if(transfer.byteLength===512*512*4)return new Uint8Array(transfer); // the roof composer validates the decoded digest.
 if(transfer.byteLength!==roofLength)return;
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',transfer)),b=>b.toString(16).padStart(2,'0')).join('');
 return sha===roofSHA&&!signal.aborted?new Uint8Array(await unpackGzip(transfer)):undefined;
}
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
 private roofPending?:AbortController;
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
    const art:Art={owner,lease,linked,camera,renderer};
    this.ready=art;accepted=true;
    const roofController=new AbortController();this.roofPending=roofController;
    const canFinish=()=>this.ready===art&&this.serial===ticket&&!roofController.signal.aborted&&ok()&&lease.current()&&linked();
    void (async()=>{
     const [f,src]=await Promise.all([import('./compose-roof.ts'),import('./roof-art.rgba.gz?url')]);
     if(!canFinish())return;
     const image=await roofAsset(src.default,roofController.signal);
     if(!image||!canFinish())return;
     const tested=lease.material;
     const V=tested.vertexShader,F=tested.fragmentShader,uniforms=tested.uniforms;
     const roof=await f.detachedRoofCompose(tested,image);
     if(!roof)return;
     let used=false;
     const sceneProof=new Group(),actor=new Mesh(lease.geometry,roof.material);
     actor.frustumCulled=false;sceneProof.add(actor);
     const baseline=()=>canFinish()&&tested.vertexShader===V&&tested.fragmentShader===F&&tested.uniforms===uniforms;
     try{
      if(!baseline())return;
      const ready=await olearyLinkPrograms(renderer,camera,scene,1,false,14000)(sceneProof,roofController.signal);
      if(!ready||!ready()||!baseline())return;
      art.roof={seat:roof,linked:ready};used=true;
     }finally{sceneProof.clear();if(!used)roof.dispose();}
    })().catch(()=>{}).finally(()=>{if(this.roofPending===roofController)this.roofPending=undefined;});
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
  this.roofPending?.abort();this.roofPending=undefined;
  this.ready=undefined;
  const serial=this.serial;
  return (flight:Flight)=>{
   if(this.serial!==serial||!q.lease.current()){disposeArt(q);return;}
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
  const roof=q.roof,liveRoof=!!roof?.linked(),mount=liveRoof?roof!.seat.material:a.material;
  try{
   this.failsafe=true;
   if(liveRoof){roof!.seat.gain.value=1;mount.uniformsNeedUpdate=true;}
   submitHarbourFrame({renderer:q.renderer,camera:q.camera,scene,mesh,
    old:a.old,donor:a.donor,geometry:a.geometry,material:mount},
    ()=>q.linked()&&a.submitting()&&(!liveRoof||!!roof?.linked()),original);
  }catch(error){this.reset(true);throw error;}finally{
   if(liveRoof){roof!.seat.gain.value=0;mount.uniformsNeedUpdate=true;}
   this.failsafe=false;
  }
 }
 reset(block=false){
  ++this.serial;
  this.pending?.abort();this.pending=undefined;
  this.roofPending?.abort();this.roofPending=undefined;
  disposeArt(this.ready);disposeArt(this.active);
  this.ready=undefined;this.active=undefined;this.paint=false;this.blocked=block;
 }
}
