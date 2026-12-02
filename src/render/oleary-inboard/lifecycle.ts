import {safe}from './codec.ts';
export type Ready<T>={alive:()=>boolean;draw:(f:T,paint:()=>void)=>boolean;dispose:()=>void;reserveChild?:()=>((f:T)=>boolean)|undefined};
type Plan<T>={current:()=>boolean;prepare:(sig:AbortSignal)=>Promise<Ready<T>|undefined>};
/** A bounded optional decoration: load only after given old peers settled.
 * No slow load can prevent or retroactively opt in to ordinary flight. */
export class OlearyTwoExteriorSeat<T extends object>{
 private ready?:Ready<T>;private run?:AbortController;private retained?:T;private looked=false;private armed=false;
 private enabled=false;
 private readonly grant:()=>boolean;private readonly ms:number;
 constructor(grant:()=>boolean,ms=8600){this.grant=grant;this.ms=ms;}
 warm(plan:Plan<T>,settled:boolean){
  if(this.looked||this.run||!settled||!safe(this.grant)||!safe(plan.current))return;
  this.looked=true;this.enabled=true;
  const c=this.run=new AbortController();const deadline=setTimeout(()=>c.abort(),this.ms);
  const permitted=()=>this.run===c&&this.enabled&&!c.signal.aborted&&safe(this.grant)&&safe(plan.current);
  void (async()=>{
   let result:Ready<T>|undefined;
   try{
    if(!permitted())return;
    result=await plan.prepare(c.signal);
    if(!result||!permitted()||!safe(result.alive))return;
    this.ready=result;result=undefined;
   }catch{/* A missing packet, late link or other unsupported offer remains stock. */}
   finally{
    clearTimeout(deadline);if(this.run===c)this.run=undefined;result?.dispose();
   }
  })();
 }
 /** Synchronous before reposition. Return a one-Use latch, never the offer. */
 begin(trusted:boolean,originalRouteIsReady:boolean,after:()=>boolean){
  const a=this.ready;
  if(!a||!this.looked||!trusted||!originalRouteIsReady||!safe(this.grant)||!safe(a.alive)){
   this.reset();this.looked=true;return undefined;
  }
  // Existing genuine Begin is sole authority for a compatible child.
  let child:((f:T)=>boolean)|undefined;
  try{child=a.reserveChild?.();}catch{/* A remains ready and untouched. */}
  this.armed=false;this.retained=undefined;this.run?.abort();this.run=undefined;
  let used=false;
  return (f:T)=>{
   if(used)return false;used=true;
   if(this.ready!==a)return false;
   if(!safe(a.alive)||!safe(after)){this.reset(false);return false;}
   this.retained=f;this.armed=true;
   try{child?.(f);}catch{/* Never change the already successful old latch. */}
   return true;
  };
 }
 paint(f:T,ownPeersAndWorld:boolean,paint:()=>void){
  const a=this.ready;
  if(!this.armed||!a){paint();return;}
  if(this.retained!==f||!ownPeersAndWorld||!safe(a.alive)||!safe(this.grant)){
   this.reset();this.looked=true;paint();return;
  }
  // Once the genuine callback enters, any foreign renderer exception is
  // still its exception. Never replay an actual frame to cover it up.
  if(!a.draw(f,paint)){this.reset();this.looked=true;}
 }
 reset(retry=true){
  this.enabled=false;this.looked=!retry;this.armed=false;this.retained=undefined;
  this.run?.abort();this.run=undefined;
  const a=this.ready;this.ready=undefined;a?.dispose();
 }
 /** A companion finish may wait for this offer without altering its deadline or Begin. */
 get prepared(){
  const a=this.ready;
  return !this.armed&&this.enabled&&!!a&&safe(this.grant)&&safe(a.alive);
 }
 get active(){return this.armed;}
}
