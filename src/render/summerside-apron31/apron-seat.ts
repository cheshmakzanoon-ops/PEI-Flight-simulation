/** Per trusted ordinary Dispatch only. State does not get to hold the
 * original world draw. A caught optional preparation failure never retries
 * the current world body. */
export type Phase='dispatch'|'flight'|'unsupported';
type SceneFrame<F extends object>={phase:Phase;flight:F|null;time:number;permitted:boolean;scopeStrength:number};
type CanvasOwner<M extends object>={id:M;current():boolean};
type Decision='original'|'owner-culled'|'one-sorted-slot';
export type Lease={live():boolean;paint(body:()=>void,strength:number):Decision;dispose():void};
type Prepare<M extends object>=(owner:CanvasOwner<M>,signal:AbortSignal,permit:()=>boolean)=>Promise<Lease|undefined>;
type Job<M extends object>={owner:CanvasOwner<M>;cancel:AbortController;timer?:ReturnType<typeof setTimeout>};
export const APRON_ATTEMPTS=2,APRON_READY_MS=8000,APRON_COLD_FLIGHT_SECONDS=90;
const yes=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
const dispose=(a:Lease|undefined)=>{try{a?.dispose();}catch{/* one optional material only */}};
export class ApronSeat<M extends object,F extends object>{
 private job?:Job<M>;
 private lease?:Lease;
 private owner?:CanvasOwner<M>;
 private flight?:F;
 private flightOwner?:CanvasOwner<M>;
 private displayed=false;
 private attemptAt=-Infinity;
 private attempts=0;
 private startFade=Infinity;
 private retired=false;
 private n=0;
 private readonly prepare:Prepare<M>;
 private readonly source:()=>CanvasOwner<M>|undefined;
 private readonly read:()=>SceneFrame<F>;
 constructor(prepare:Prepare<M>,source:()=>CanvasOwner<M>|undefined,read:()=>SceneFrame<F>){
  this.prepare=prepare;this.source=source;this.read=read;
 }
 private closeJob(j:Job<M>,abort:boolean){
  if(j.timer!==undefined){clearTimeout(j.timer);j.timer=undefined;}
  if(this.job===j)this.job=undefined;
  if(abort)j.cancel.abort();
 }
 private clear(){
  if(this.job)this.closeJob(this.job,true);
  const a=this.lease;this.lease=undefined;this.owner=undefined;dispose(a);
 }
 /** Only the host's real selected-site Begin may hand over a new flight
  * object; the original UI is always allowed to start on stock. */
 begin(flight:F,originalTrustedStart:boolean){
  const frame=this.read(),old=this.flight;
  const accepted=!old&&!this.retired&&originalTrustedStart&&frame.phase==='dispatch'&&frame.permitted;
  if(!accepted){this.reset(false);return;}
  this.flight=flight;this.flightOwner=this.owner??this.job?.owner;
  this.displayed=false;
  this.startFade=this.lease?-Infinity:Infinity;
 }
 reset(freshDispatch:boolean){
  this.clear();this.flight=undefined;this.flightOwner=undefined;this.displayed=false;this.startFade=Infinity;
  this.attemptAt=-Infinity;this.attempts=0;this.retired=!freshDispatch;
 }
 private consider(frame:SceneFrame<F>){
  if(this.retired||!frame.permitted||frame.phase==='unsupported'||this.job||this.lease||
     this.n<this.attemptAt||this.attempts>=APRON_ATTEMPTS||frame.phase==='flight'&&
     (this.flight!==frame.flight||!Number.isFinite(frame.time)||frame.time<0||frame.time>APRON_COLD_FLIGHT_SECONDS))return;
  let a:CanvasOwner<M>|undefined;
  try{a=this.source();}catch{return;}
  if(!a||!yes(a.current))return;
  if(frame.phase==='flight'){
   const first=this.flightOwner;
   if(first&&(!yes(first.current)||first.id!==a.id)){this.retired=true;return;}
   this.flightOwner=first??a;
  }
  const job:Job<M>={owner:a,cancel:new AbortController()};this.job=job;
  this.attempts++;this.attemptAt=this.n+24;
  job.timer=setTimeout(()=>{if(this.job===job)this.closeJob(job,true);},APRON_READY_MS);
  const allowed=()=>{
   const f=this.read();
   return !this.retired&&!job.cancel.signal.aborted&&(this.job===job||this.owner===job.owner)&&yes(job.owner.current)&&
    f.permitted&&(f.phase==='dispatch'||f.phase==='flight'&&this.flight===f.flight&&
      (this.owner===job.owner||Number.isFinite(f.time)&&f.time>=0&&f.time<=APRON_COLD_FLIGHT_SECONDS));
  };
  void Promise.resolve().then(()=>allowed()?this.prepare(job.owner,job.cancel.signal,allowed):undefined).then(x=>{
   if(this.job!==job||!x||!allowed()||!yes(x.live)){dispose(x);return;}
   this.owner=job.owner;this.lease=x;
   const state=this.read();this.startFade=state.phase==='dispatch'?-Infinity:state.time;
  }).catch(()=>{}).finally(()=>{this.closeJob(job,this.owner!==job.owner);});
 }
 paint(body:()=>void){
  const f=this.read();this.n++;
  if(f.phase==='dispatch'&&!f.permitted){this.clear();body();return;}
  if(!f.permitted||f.phase==='unsupported'||f.phase==='flight'&&(!this.flight||f.flight!==this.flight||
     !Number.isFinite(f.time)||f.time<0)){
   this.reset(false);body();return;
  }
  if(this.retired){body();return;}
  const a=this.lease;
  if(a&&!yes(a.live)){
   // A normal terrain restamp can change BufferAttribute.version before
   // the art ever appears, without replacing the original P/N/Layer bytes.
   // Requalify the SAME still-live source at most within the cold budget.
   // Once a real slot has selected art (or identity was lost), never rearm.
   const sameOriginal=!!this.owner&&this.owner.id===this.flightOwner?.id&&yes(this.owner.current);
   this.clear();
   if(f.phase==='flight'&&(this.displayed||!sameOriginal))this.retired=true;
   body();if(!this.retired)this.consider(this.read());return;
  }
  if(this.job&&!yes(this.job.owner.current)){
   this.closeJob(this.job,true);
   if(f.phase==='flight')this.retired=true;
   body();return;
  }
  if(f.phase==='flight'&&a&&Number.isFinite(f.scopeStrength)&&f.scopeStrength>0){
   const x=Math.max(0,Math.min(1,(f.time-this.startFade)/.9)),gain=Math.min(1,f.scopeStrength)*x*x*(3-2*x);
   if(gain>0){
    try{
     const result=a.paint(body,gain);
     if(result==='one-sorted-slot')this.displayed=true;
     if(result==='original'){this.clear();this.retired=true;}
    }catch(error){
     this.clear();this.retired=true;throw error; // never repeat a foreign world draw
    }
    return;
   }
  }
  body();this.consider(this.read());
 }
}
