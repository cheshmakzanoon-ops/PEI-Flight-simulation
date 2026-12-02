import type{ExactRowOffer}from'../rustico-timber-finish/shared-post-sort-loan.ts';
export type RoadDisposition='original'|'owner-culled'|'one-sorted-slot';
export type RoadLease=Readonly<{
 live():boolean;reserve():boolean;
 exactCoownedRow?:(permit:()=>boolean)=>ExactRowOffer|undefined;
 paint(permit:()=>boolean,body:()=>void):RoadDisposition;
 dispose():void;
}>;
type Prepare=(signal:AbortSignal,stillDispatch:()=>boolean)=>Promise<RoadLease|undefined>;
const yes=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
const release=(p:RoadLease|undefined)=>{try{p?.dispose();}catch{/* optional material only */}};
const WARM_BUDGET_MS=9000;

/** An optional material is allowed only in the trusted lease's departure.
 * Source and view losses cannot rearm it in that flight. The surveyed harbour
 * roof and lighthouse remain independently owned. */
export function makeHarbourviewSession<H extends object,F extends object>(){
 type Run={host:H;status:'warming'|'ready'|'latched'|'flight';dispatch:()=>boolean;abort:AbortController;
  timer?:ReturnType<typeof setTimeout>;lease?:RoadLease;flight?:F};
 let current:Run|undefined,spentHost:H|undefined,inside=false,postpone:RoadLease|undefined;
 function clearTimer(j:Run){
  if(j.timer!==undefined){clearTimeout(j.timer);j.timer=undefined;}
 }
 function retire(){
  const j=current;current=undefined;
  if(!j)return;
  clearTimer(j);j.abort.abort();
  if(inside)postpone=j.lease;
  else release(j.lease);
 }
 function warm(host:H,dispatch:()=>boolean,make:Prepare){
  if(inside||current||host===spentHost||!yes(dispatch))return;
  spentHost=host;
  const j:Run={host,status:'warming',dispatch,abort:new AbortController()};
  current=j;
  const still=()=>current===j&&(j.status==='warming'||j.status==='ready')&&!j.abort.signal.aborted&&yes(dispatch);
  j.timer=setTimeout(()=>{if(current===j&&j.status==='warming')retire();},WARM_BUDGET_MS);
  void Promise.resolve().then(()=>still()?make(j.abort.signal,still):undefined).then(p=>{
   if(!p||!still()||!yes(p.live)){release(p);if(current===j)retire();return;}
   clearTimer(j);j.lease=p;j.status='ready';
  }).catch(()=>{if(current===j)retire();});
 }
 // This call is synchronous from the existing actual Begin before reposition.
 // Seal against the current exact original road in Dispatch.
 function seal(host:H|undefined,trusted:boolean){
  const j=current;
  if(host)spentHost=host;
  if(!trusted||!j||j.host!==host||j.status!=='ready'||!j.lease||!yes(j.dispatch)||!yes(j.lease.reserve)){
   retire();return;
  }
  j.status='latched';
 }
 // Reposition already happened; bind only to the fresh real flight.
 // Do not recheck a Dispatch-only phase after its host became active.
 function begin(host:H,flight:F){
  const j=current;
  if(!j||j.host!==host||j.status!=='latched'||!j.lease||!yes(j.lease.live)){retire();return;}
  j.flight=flight;j.status='flight';
 }
 function paint(host:H,flight:F,inSlot:()=>boolean,body:()=>void){
  if(inside)throw Error('reentrant Harbourview road lease');
  const j=current,p=j?.lease;
  if(!j||!p||j.status!=='flight'){body();return;}
  if(j.host!==host||j.flight!==flight){retire();body();return;}
  const live=()=>current===j&&j.status==='flight'&&j.host===host&&j.flight===flight&&yes(inSlot)&&yes(p.live);
  if(!live()){retire();body();return;}
  inside=true;
  try{
   const result=p.paint(live,body);
   // Genuine culling is harmless. Lost identity/phase/row cannot re-arm.
   if(result==='original'||!live())retire();
  }catch(e){
   retire();throw e; // never replay an entered ordinary body, including Q
  }finally{
   inside=false;const q=postpone;postpone=undefined;release(q);
  }
 }
 /** Scratch handoff is bound to the same existing admitted road flight. */
 function withExactCoownedRow<T>(host:H,flight:F,inSlot:()=>boolean,use:(offer:ExactRowOffer)=>T):T|undefined{
  if(inside)return;
  const j=current,p=j?.lease;
  if(!j||!p||j.host!==host||j.flight!==flight||j.status!=='flight'||!p.exactCoownedRow)return;
  let presenting=true;
  const live=()=>presenting&&current===j&&j.status==='flight'&&j.host===host&&j.flight===flight&&yes(inSlot)&&yes(p.live);
  if(!live())return;
  const offer=p.exactCoownedRow(live);
  if(!offer)return;
  inside=true;
  try{return use(offer);}
  catch(e){retire();throw e;}
  finally{presenting=false;inside=false;const dead=postpone;postpone=undefined;release(dead);}
 }
 return {warm,seal,begin,paint,retire,withExactCoownedRow};
}
