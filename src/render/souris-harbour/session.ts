import type {Camera, WebGLRenderer} from 'three';
import {Group, Mesh,Texture} from 'three';
import {unpackGzip} from '../../sim/compression.ts';
import {olearyLinkPrograms} from '../oleary-railway/program-gate.ts';
import type {HarbourOwner} from './geometry.ts';
import type {RoadRoofChoice,SourceLease as PavementRoofSource} from '../souris-road-join/junction/native.types.ts';
import type {detachedRoofCompose} from './compose-roof.ts';
import {submitHarbourFrame} from './submission.ts';
import {StableDispatchOwner,holdsDispatchAttempt} from './dispatch-owner.ts';
import {DepartureVariant} from '../souris-harbour-roadside/latched-variant.ts';
import type {RoadsideExtension} from '../souris-harbour-roadside/index.ts';
import type {RoadsidePaint,RoadsidePeers} from '../souris-harbour-roadside/roadside-frame.ts';
type Lease=NonNullable<Awaited<ReturnType<typeof import('./geometry.ts')['prepareHarbour']>>>;
type Permit=()=>boolean;
type Roof=NonNullable<Awaited<ReturnType<typeof detachedRoofCompose>>>;
type AboveGrade=NonNullable<Awaited<ReturnType<typeof import('../souris-harbour-relief/index.ts')['prepareSourisAboveGradeArt']>>>;
type Art={owner:HarbourOwner;lease:Lease;linked:()=>boolean;camera:Camera;renderer:WebGLRenderer;
 roof?:{seat:Roof;linked:()=>boolean};aboveGrade?:AboveGrade;roadside?:DepartureVariant<RoadsideExtension>};
const roofLength=73686,roofSHA='48d340e464bf04cc4f375f914cd78039fc26293d3bd3969903e81558ab543dda';
function disposeArt(a:Art|undefined){a?.roadside?.dispose();a?.aboveGrade?.dispose();a?.roof?.seat.dispose();a?.lease.dispose();}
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
 private abovePending?:AbortController;
 private attemptedAbove=false;
 private mountedAbove?:AboveGrade;
 private roadRoofSlot?:RoadRoofChoice;
 private roadsideRoof?:Permit;
 private ready?:Art;
 private active?:Art&{flight:Flight};
 private blocked=false;
 private paint=false;
 private failsafe=false;
 private ownerHistory=new StableDispatchOwner();
 wait(ok:Permit,owner:HarbourOwner|undefined,renderer:WebGLRenderer,camera:Camera){
  if(!ok()){this.reset();return;}
  if(this.ready){
   const q=this.ready;
   if(!q.lease.current()||!q.linked()){this.reset();return;}
   this.paint=true;
   return;
  }
  if(this.blocked||this.pending||this.active)return;
  if(!owner?.mesh.geometry.boundingSphere){this.ownerHistory.clear();return;}
  const {mesh,scene}=owner,geometry=mesh.geometry,material=mesh.material;
  if(!owner.current()||geometry.getAttribute('position')?.count!==13953||
     geometry.getAttribute('facadeStyle')?.getX(1989)!==87){this.ownerHistory.clear();return;}
  if(!this.ownerHistory.see(mesh,geometry,material,renderer.info.render.frame))return;
  const ctrl=new AbortController();this.pending=ctrl;
  const ticket=++this.serial;
  const current=()=>this.serial===ticket&&owner.current();
  const dispatchCurrent=()=>!ctrl.signal.aborted&&current()&&mesh.geometry===geometry&&mesh.material===material&&ok();
  let failed=false;
  void (async()=>{
   const [a,u]=await Promise.all([import('./geometry.ts'),import('./facades.bin.gz?url')]);
   if(!dispatchCurrent())return;
   const res=await fetch(u.default,{signal:ctrl.signal,credentials:'same-origin'});
   if(!dispatchCurrent())return;
   if(!res.ok){failed=true;return;}
   const size=res.headers.get('content-length');
   if(size!==null&&![transferBytes,bytes].includes(Number(size))){failed=true;return;}
   const body=await exactTransfer(await res.arrayBuffer());
   if(!dispatchCurrent())return;
   if(!body){failed=true;return;}
   const lease=await a.prepareHarbour({...owner,current},body);
   if(!lease){failed=dispatchCurrent();return;}
   let accepted=false;
   const bench=new Group(),sample=new Mesh(lease.geometry,lease.material);
   sample.frustumCulled=false;bench.add(sample);
   try{
    if(!dispatchCurrent()||!lease.current())return;
    const ready=await olearyLinkPrograms(renderer,camera,scene,1,false,14000)(bench,ctrl.signal);
    const gl=renderer.getContext();
    const at=()=>((renderer.properties.get(lease.material) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program);
    const program=at();
    const linked=()=>!!ready&&ready()&&!!program&&!gl.isContextLost()&&at()===program;
    if(!dispatchCurrent()||!lease.current())return;
    if(!linked()||!program||!gl.getProgramParameter(program,gl.LINK_STATUS)||gl.getAttribLocation(program,'homeFinish')<0){failed=true;return;}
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
  })().catch(()=>{failed=dispatchCurrent();}).finally(()=>{
   if(this.pending===ctrl){
    this.pending=undefined;
    if(!this.ready){
     this.blocked=holdsDispatchAttempt(dispatchCurrent(),failed);
     this.ownerHistory.clear();
    }
   }
  });
 }
 /** Optional and prepared only after the already released roof and signed ground.
  * A failed or unfinished request must not delay Begin or retire them. */
 waitAboveGrade(ok:Permit){
  const art=this.ready,roof=art?.roof;
  if(!art||!roof||art.aboveGrade||this.abovePending||this.attemptedAbove||!this.contactRoofPrepared||!ok())return;
  this.attemptedAbove=true;
  const token=this.serial,control=this.abovePending=new AbortController();
  const {lease,owner,renderer,camera}=art,old=roof.seat.material;
  const prepared=()=>token===this.serial&&this.ready===art&&art.roof===roof&&this.contactRoofPrepared&&owner.current()&&ok();
  const during=()=>token===this.serial&&((this.ready===art&&this.contactRoofPrepared)||
   this.active?.lease===lease&&this.active?.roof===roof&&roof.linked()&&art.linked());
  void (async()=>{
   const m=await import('../souris-harbour-relief/index.ts');
   if(control.signal.aborted||!prepared())return;
   const staged=await m.prepareSourisAboveGradeArt({
    geometry:lease.geometry,material:old,ownerCurrent:owner.current,prepared,
    accept({source,candidate,current,material}){
     const own=()=>during()&&current()&&old.uniforms.capMap75?.value instanceof Texture&&
      material.uniforms.capGain75===old.uniforms.capGain75&&material.uniforms.capMap75===old.uniforms.capMap75&&
      material.uniforms.srsWestLive===old.uniforms.srsWestLive;
     if(!prepared()||!own())return;
     return lease.bindAuthoredAlternate(source,candidate,own);
    }
   },renderer,camera,owner.scene,control.signal);
   if(!staged)return;
   if(!prepared()||control.signal.aborted||!staged.current())staged.dispose();
   else{art.aboveGrade=staged;}
  })().catch(()=>{}).finally(()=>{if(this.abovePending===control)this.abovePending=undefined;});
 }
 /** Extra shoreline houses are entirely optional to the already prepared
  * original roof/grade art. Never wait for them at the trusted Start. */
 waitRoadside(ok:Permit,url:URL){
  const a=this.ready,v=a?.aboveGrade,r=a?.roof;
  if(!a||!v?.current()||!r?.linked()||!ok())return;
  const serial=this.serial;
  const identity=()=>serial===this.serial&&a.aboveGrade===v&&a.roof===r&&a.owner.current()&&a.linked()&&
   (this.ready===a||this.active?.lease===a.lease&&this.active.aboveGrade===v&&this.active.roof===r);
  const prepare=()=>this.ready===a&&identity()&&this.contactRoofPrepared&&v.current()&&ok();
  const lane=a.roadside??=new DepartureVariant<RoadsideExtension>();
  lane.prepare(prepare,async signal=>{
   const m=await import('../souris-harbour-roadside/index.ts');
   if(signal.aborted||!prepare())return;
   return m.prepareRoadsideExtension({above:v.geometry,foundation:a.lease.geometry,ancestor:v.material,current:identity,
    prepared:prepare,linkedAbove:v.current,accept:q=>prepare()?a.lease.bindRoadsideAlternate(q):undefined,
    renderer:a.renderer,camera:a.camera,scene:a.owner.scene,url},signal);
  });
 }
 get aboveGradeReady(){return !!this.ready?.aboveGrade?.current();}
 start(trusted:boolean,ok:Permit,groundStarting=false,roadsidePeersStarting=false){
  const q=this.ready;
  if(!trusted||!ok()||!this.paint||!q||!q.linked()||!q.lease.current()||!q.lease.exact()){
   this.reset(true);return;
  }
  this.roofPending?.abort();this.roofPending=undefined;
  this.abovePending?.abort();this.abovePending=undefined;
  if(!groundStarting||!q.aboveGrade?.current()||!q.roof?.linked()){
   q.roadside?.dispose();q.aboveGrade?.dispose();q.aboveGrade=undefined;
  }else q.roadside?.depart(trusted,ok,roadsidePeersStarting);
  this.ready=undefined;
  const serial=this.serial;
  return (flight:Flight)=>{
   if(this.serial!==serial||!q.lease.current()){disposeArt(q);return;}
   this.blocked=true;
   this.active={...q,flight};
  };
 }
 get prepared(){return this.paint&&!!this.ready&&this.ready.lease.current()&&this.ready.linked();}
 /** A companion original-terrain finish is admitted only alongside this live roof. */
 get contactRoofPrepared(){
  return this.prepared&&!!this.ready?.roof?.linked();
 }
 get contactRoofDuringDraw(){
  const a=this.active;
  if(!a||!this.failsafe||!a.linked()||!a.roof?.linked())return false;
  if(this.roadsideRoof)return this.roadsideRoof();
  if(a.lease.submitting())return true;
  const q=this.mountedAbove,roof=a.roof.seat.material;
  return !!q&&q===a.aboveGrade&&q.gain.value===1&&q.submitting()&&roof.uniforms.capGain75?.value===1&&
   q.material.uniforms.capMap75===roof.uniforms.capMap75&&roof.uniforms.capMap75?.value instanceof Texture&&
   q.material.uniforms.srsWestLive===roof.uniforms.srsWestLive;
 }
 /** Read-only original composed roof source for optional pavement prep.
  * The pavement preflight binds its existing eight exact banks separately. */
 junctionRoofSource():PavementRoofSource|undefined{
  const a=this.ready;
  if(!a?.roof||!this.contactRoofPrepared)return;
  const {owner,roof,lease}=a,serial=this.serial;
  return {mesh:owner.mesh,scene:owner.scene,prefix:lease.geometry,donor:lease.donor,current:()=>
   serial===this.serial&&owner.current()&&a.linked()&&roof.linked()&&
   ((this.ready?.lease===lease&&this.ready.roof===roof)||(this.active?.lease===lease&&this.active.roof===roof))};
 }
 /** Only available inside the existing selected physical Harbour draw.
  * Tests/polls outside the actual geometry bracket cannot mint a slot. */
 get junctionRoofDuringDraw(){
  const q=this.roadRoofSlot;
  return q?.live()?q:undefined;
 }
 get inFlight(){return !!this.active;}
 draw(flight:Flight,ok:Permit,original:(rail?:RoadsidePaint)=>void,groundCurrent:Permit=()=>false,
  roadsidePeers?:()=>RoadsidePeers|undefined){
  const q=this.active;
  if(!q){original();return;}
  if(this.failsafe){original();return;}
  if(flight!==q.flight||!ok()||!q.linked()||!q.lease.current()){
   this.reset(true);original();return;
  }
  const {mesh,scene}=q.owner,a=q.lease;
  const roof=q.roof,liveRoof=!!roof?.linked(),mount=liveRoof?roof!.seat.material:a.material;
  let above=q.aboveGrade;
  if(above&&(!liveRoof||!above.current()||!groundCurrent())){
   q.roadside?.dispose();above.dispose();above=undefined;q.aboveGrade=undefined;
  }
  const option=q.roadside?.use(()=>!!above&&!!liveRoof);
  if(option&&above&&roof){
   const signature=option.shape.above===above.geometry&&option.shape.foundation===a.geometry;
   if(!signature)q.roadside?.retire(option);
   const peers=signature?roadsidePeers?.():undefined;
   if(peers){
    if(this.drawRoadside(q,above,roof,option,peers,ok,groundCurrent,original))return;
   }
   // A culled/not-yet-physically-returned peer is not loss of the
   // Begin-latched art. Render the unchanged original world now.
  }
  let lostAbove=false;
  try{
   this.failsafe=true;
   if(liveRoof){roof!.seat.gain.value=1;mount.uniformsNeedUpdate=true;}
   if(above){above.gain.value=1;above.material.uniformsNeedUpdate=true;this.mountedAbove=above;}
   const prefix=above&&liveRoof&&a.geometry.index?{
    count:a.geometry.index.count,material:mount,
    live:()=>!!above&&q.linked()&&!!roof?.linked()&&above.submitting()
   }:undefined;
   const selected=above?.geometry??a.geometry;
   // Read-only positive selection uses EXACTLY the original native
   // submission gate below, not a hopeful future prefix fallback.
   const drawable=()=>q.linked()&&(above?above.submitting()&&groundCurrent():a.submitting())&&(!liveRoof||!!roof?.linked());
   if(liveRoof&&roof){
    const u=roof.seat.material.uniforms;
    const choice:RoadRoofChoice={mesh,scene,geometry:selected,prefix:a.geometry,donor:a.donor,branch:above?'above-grade':'published',
     live:()=>this.roadRoofSlot===choice&&this.active===q&&this.failsafe&&mesh.geometry===selected&&mesh.material===a.donor&&
       drawable()&&u.capGain75?.value===1&&u.srsWestLive?.value===1&&u.capMap75?.value instanceof Texture&&
       (!above||(above===q.aboveGrade&&above===this.mountedAbove&&above.gain.value===1&&
        above.material.uniforms.capGain75===u.capGain75&&above.material.uniforms.capMap75===u.capMap75&&
        above.material.uniforms.srsWestLive===u.srsWestLive))};
    this.roadRoofSlot=choice;
   }
   const used=submitHarbourFrame({renderer:q.renderer,camera:q.camera,scene,mesh,
    old:a.old,donor:a.donor,geometry:selected,material:above?.material??mount},
    ()=>{
     const live=drawable();
     if(above&&!live)lostAbove=true;
     return live;
    },original,prefix);
   if(above&&!used)lostAbove=true;
  }catch(error){this.reset(true);throw error;}finally{
   if(liveRoof){roof!.seat.gain.value=0;mount.uniformsNeedUpdate=true;}
   if(above){above.gain.value=0;above.material.uniformsNeedUpdate=true;}
   this.mountedAbove=undefined;this.roadRoofSlot=undefined;this.failsafe=false;
   if(above&&lostAbove&&q.aboveGrade===above){above.dispose();q.aboveGrade=undefined;}
  }
 }
 private drawRoadside(q:Art&{flight:Flight},above:AboveGrade,roof:NonNullable<Art['roof']>,option:RoadsideExtension,
  peers:RoadsidePeers,ok:Permit,groundCurrent:Permit,original:(rail?:RoadsidePaint)=>void){
  const {mesh,scene}=q.owner,a=q.lease;
  const g=option.shape.geometry,m=roof.seat.material,u=m.uniforms;
  const root=()=>this.active===q&&this.failsafe&&ok()&&q.owner.current()&&q.linked()&&
    q.aboveGrade===above&&q.roof===roof&&mesh.material===a.donor;
  const foundation=()=>root()&&roof.linked()&&u.capGain75?.value===1&&u.srsWestLive?.value===1&&u.capMap75?.value instanceof Texture;
  const incumbent=()=>foundation()&&above.current()&&groundCurrent()&&above.gain.value===1&&
    above.material.uniforms.capGain75===u.capGain75&&above.material.uniforms.capMap75===u.capMap75&&
    above.material.uniforms.srsWestLive===u.srsWestLive;
  // Ground and road ask this about the later normal Q placement, before
  // their own paint. No actual return receipt may enter this look-ahead.
  const roofPort=()=>foundation()&&mesh.geometry===g&&option.submitting();
  let lostAbove=false;
  try{
   this.failsafe=true;roof.seat.gain.value=1;m.uniformsNeedUpdate=true;
   above.gain.value=1;above.material.uniformsNeedUpdate=true;
   this.roadsideRoof=roofPort;
   const choice:RoadRoofChoice={mesh,scene,geometry:g,prefix:a.geometry,donor:a.donor,branch:'above-grade',
    live:()=>this.roadRoofSlot===choice&&roofPort()};
   this.roadRoofSlot=choice;
   const tag=option.paint({renderer:q.renderer,camera:q.camera,scene,flight:q.flight,mesh,donor:a.donor,old:a.old,
    option,peers,root,incumbent:{material:above.material,current:incumbent},foundation:{material:m,current:foundation}},original);
   // The world has not painted on a pre-mount rejection. Resume the
   // existing incumbent wrapper only after these temporary ports unwind.
   if(tag==='unmounted'){q.roadside?.retire(option);return false;}
   lostAbove=tag==='foundation'||!incumbent();
   if(tag==='owner-lost'||tag==='ordinary'||!option.shape.current()||!option.linked()||lostAbove)q.roadside?.retire(option);
   return true;
  }catch(error){
   try{this.reset(true);}catch{/* keep the original renderer exception */}
   throw error;
  }finally{
   roof.seat.gain.value=0;m.uniformsNeedUpdate=true;
   above.gain.value=0;above.material.uniformsNeedUpdate=true;
   this.roadsideRoof=undefined;this.roadRoofSlot=undefined;this.failsafe=false;
   if(lostAbove&&q.aboveGrade===above){above.dispose();q.aboveGrade=undefined;}
  }
 }
 reset(block=false){
  ++this.serial;
  this.ownerHistory.clear();
  this.pending?.abort();this.pending=undefined;
  this.roofPending?.abort();this.roofPending=undefined;
  this.abovePending?.abort();this.abovePending=undefined;this.mountedAbove=undefined;this.roadsideRoof=undefined;this.roadRoofSlot=undefined;this.attemptedAbove=false;
  disposeArt(this.ready);disposeArt(this.active);
  this.ready=undefined;this.active=undefined;this.paint=false;this.blocked=block;
 }
}
