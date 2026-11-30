/** Admission and per-flight ownership of the ordinary Souris harbour wall. */
export const SOURIS_SIDE4_ROUTE='souris-waterfront-pass';
const departure='departure='+SOURIS_SIDE4_ROUTE;
export function allowsStandardSide4(search:string){
 const q=search.startsWith('?')?search.slice(1):search;
 if(!q)return true;
 const words=q.split('&'),diagnostics=words.filter(p=>p==='diagnostics'||p==='diagnostics=1');
 return words.length===new Set(words).size&&diagnostics.length<=1&&words.every(p=>p===departure||diagnostics.some(d=>d===p));
}
export type ProofActor={present:()=>boolean;dispose:()=>void};
export type DispatchFrame={route:string;search:string;mode:'dispatch'|'flight'|'closed';view:'Chase'|'other';exactSource:boolean;selected:boolean};
export type FlightFrame<F extends object>=DispatchFrame&{flight:F;contextGood:boolean};
const allowed=(a:DispatchFrame)=>a.route===SOURIS_SIDE4_ROUTE&&a.selected&&a.exactSource&&allowsStandardSide4(a.search)&&a.view==='Chase';
export class Side4Session<F extends object>{
 private actor?:ProofActor;
 private phase_:'cold'|'preparing'|'ready'|'active'|'stock'='cold';
 private flight?:F;
 private epoch=0;
 private binding?:string;
 get phase(){return this.phase_;}
 observeDispatch(a:DispatchFrame){
  if(this.phase_!=='cold'||a.mode!=='dispatch'||!allowed(a))return;
  this.binding=a.search;this.phase_='preparing';return ++this.epoch;
 }
 accept(token:number,a:DispatchFrame,candidate:ProofActor){
  if(this.phase_!=='preparing'||token!==this.epoch||a.search!==this.binding||a.mode!=='dispatch'||!allowed(a)||!candidate.present()){
   candidate.dispose();return false;
  }
  this.actor=candidate;this.phase_='ready';return true;
 }
 begin(a:DispatchFrame,trusted:boolean,next:F){
  if(this.phase_!=='ready'||!trusted||a.mode!=='dispatch'||!allowed(a)||a.search!==this.binding||!this.actor?.present()){
   this.retire();return false;
  }
  this.flight=next;this.phase_='active';return true;
 }
 inFlight(a:FlightFrame<F>){
  if(this.phase_!=='active')return false;
  if(a.flight!==this.flight||a.mode!=='flight'||!allowed(a)||a.search!==this.binding||!a.contextGood||!this.actor?.present()){
   this.retire();return false;
  }
  return true;
 }
 retire(){const prior=this.actor;this.actor=undefined;this.flight=undefined;this.phase_='stock';this.epoch++;prior?.dispose();}
}
