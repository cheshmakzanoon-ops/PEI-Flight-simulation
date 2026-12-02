/** The existing meadow layer may spend the first low-flight frames signing or fading.
 * Do not borrow its ground draw in that interval. Only a lease prepared before
 * trusted Begin may wait, and it cannot recover after first activation or loss. */
import {makeRoadFinishSession,type RoadFinishLease} from '../road-finish/road-finish-session.ts';

export type GroundSample=Readonly<{proof:'cold'|'checking'|'ready'|'stock';strength:number}>;
type Lease<F extends object,O>=RoadFinishLease<F,O>&Readonly<{sample:()=>GroundSample|undefined}>;
type Clock=Readonly<{sim:number;wall:number}>;
const rank={cold:0,checking:1,ready:2,stock:3} as const;
const yes=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
export function makeGroundFinishSession<F extends object,O>(){
 const base=makeRoadFinishSession<F,O>();
 let epoch0:object|undefined,flight:F|undefined,lease:Lease<F,O>|undefined;
 let startClock:Clock|undefined,last:Clock|undefined,strength=0,proof=0,active=false;
 function retire(){base.retire();lease=undefined;flight=undefined;startClock=last=undefined;strength=proof=0;active=false;}
 function reset(epoch:object){if(epoch===epoch0)return;retire();epoch0=epoch;base.reset(epoch);}
 function warm(epoch:object,allowed:()=>boolean,prepare:(a:AbortSignal,p:()=>boolean)=>Promise<Lease<F,O>|undefined>){
  return base.warm(epoch,allowed,async (a,p)=>{
   const v=await prepare(a,p);if(!v)return;
   const wrapped={...v,close(){if(lease===wrapped)lease=undefined;v.close();}};
   if(p())lease=wrapped;
   return wrapped;
  });
 }
 function start(epoch:object,f:F,allowed:boolean,t:Clock){
  if(epoch!==epoch0||flight)return false;
  if(!base.start(epoch,f,allowed&&Number.isFinite(t.sim)&&Number.isFinite(t.wall))){retire();return false;}
  flight=f;startClock=last={...t};return true;
 }
 function offer(epoch:object,f:F,allowed:()=>boolean,t:Clock){
  if(epoch!==epoch0||f!==flight||!lease||!startClock||!last)return;
  const stop=()=>{retire();return undefined;};
  if(!yes(allowed)||!Number.isFinite(t.sim)||!Number.isFinite(t.wall)||t.sim<last.sim||t.wall<last.wall)return stop();
  let z:GroundSample|undefined;try{z=lease.sample();}catch{return stop();}
  if(!z||z.proof==='stock'||!Object.hasOwn(rank,z.proof)||!Number.isFinite(z.strength)||z.strength<strength||z.strength>1||
    rank[z.proof]<proof||(z.proof!=='ready'&&z.strength!==0)||(!active&&(t.sim-startClock.sim>2||t.wall-startClock.wall>12000)))return stop();
  last={...t};strength=z.strength;proof=rank[z.proof];
  if(z.strength!==1)return active?stop():undefined;
  active=true;
  const o=base.offer(epoch,f,allowed);
  if(!o)retire();
  return o;
 }
 return {reset,warm,start,offer,retire,cold:base.cold};
}
