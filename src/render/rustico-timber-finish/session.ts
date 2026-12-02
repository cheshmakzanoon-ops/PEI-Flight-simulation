/** Optional finish scoped to the existing real Dispatch, Begin and flight. Null art never delays or changes Begin. */
import type {ExactRowOffer} from './shared-post-sort-loan.ts';
import type {createTimber428Lease} from './lease.ts';
type Lease=ReturnType<typeof createTimber428Lease>;
type Admit='dispatch'|'begin'|'flight';
type Make=(signal:AbortSignal,admit:(stage:Admit)=>boolean)=>Lease;
const valid=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
export function makeRusticoTimberSession<H extends object,F extends object>(){
 type Warm={host:H;epoch:AbortController;dispatch:()=>boolean;make:Make;side?:Lease;state:'warm'|'ready'|'begin'|'flight';f?:F;inFlight?:()=>boolean};
 let owner:Warm|undefined,was:H|undefined,armedRender=false;
 const retire=()=>{
  const old=owner;owner=undefined;old?.epoch.abort();old?.side?.dispose();
 };
 const dispatch=(host:H,known:()=>boolean,offer:Make)=>{
  if(owner||host===was||!valid(known))return;
  const w:Warm={host,epoch:new AbortController(),dispatch:known,make:offer,state:'warm'};
  owner=w;was=host;
  const admits=(t:Admit)=>owner===w&&!w.epoch.signal.aborted&&(t==='dispatch'?
   (w.state==='warm'||w.state==='ready')&&valid(w.dispatch):t==='begin'?w.state==='begin':
    w.state==='flight'&&!!w.inFlight&&valid(w.inFlight));
  try{
   w.side=offer(w.epoch.signal,admits);
   void w.side.settled.then(ok=>{
    if(owner!==w)return;
    if(ok&&w.state==='warm'&&valid(known)){w.state='ready';return;}
    retire();
   },()=>{if(owner===w)retire();});
  }catch{retire();}
 };
 // Must be called only from original start input while the old measured roof
 // is still Dispatch-ready. It only remembers an already linked variant.
 const seal=(host:H,realBegin:boolean)=>{
  const w=owner;was=host;
  if(!w||w.host!==host||w.state!=='ready'||realBegin!==true||!w.side||!valid(w.dispatch)||!valid(w.side.ready)){
   retire();return false;
  }
  w.state='begin';return true;
 };
 // The normal engine just performed its independent original Q begin and
 // repositioned. Bind the newly real F; never initialize an actual player.
 const afterOriginalBegin=(host:H,flight:F,oldRoofMounted:()=>boolean,flightRoom:()=>boolean)=>{
  const w=owner;
  if(!w||w.host!==host||w.state!=='begin'||!w.side||!valid(oldRoofMounted)||!w.side.begin(true)){retire();return;}
  w.state='flight';w.f=flight;w.inFlight=flightRoom;
 };
 const withOffer=<R>(host:H,flight:F,run:(offer:ExactRowOffer)=>R)=>{
  const w=owner;
  if(!w||w.state!=='flight'||armedRender)return;
  if(w.host!==host||w.f!==flight||!w.inFlight||!valid(w.inFlight)){retire();return;}
  armedRender=true;
  try{
   const result=w.side?.withExactCoownedRow(run);
   if(result===undefined)retire(); // No late art mounting after any real refusal.
   return result;
  }
  catch(e){retire();throw e;}
  finally{armedRender=false;}
 };
 return {dispatch,seal,afterOriginalBegin,withOffer,retire,readiness:()=>owner?.state??'stock'};
}
