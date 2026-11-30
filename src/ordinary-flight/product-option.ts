/** Prototype only. No app import, renderer mount, or shipped public switch. */
export const envelopeRoute='georgetown-low';
export const envelopeOption='neighborhoodFacadeStudy';
const departureToken='departure=georgetown-low', switchToken='neighborhoodFacadeStudy=1';
export function observeEnvelopeOption(search:string){
 const raw=search.startsWith('?')?search.slice(1):search,pieces=raw.split('&');
 const known=new Set([departureToken,switchToken,'diagnostics','diagnostics=1']);
 const diag=pieces.filter(k=>k==='diagnostics'||k==='diagnostics=1');
 const exact=pieces.every(k=>known.has(k))&&new Set(pieces).size===pieces.length&&diag.length<=1&&pieces.includes(departureToken);
 const chosen=exact&&pieces.includes(switchToken);
 return Object.freeze({
  route:envelopeRoute,chosen,supportedRequest:exact,
  internalStockSearch:chosen?'?'+pieces.filter(x=>x!==switchToken).join('&'):search,
  apply:'?'+departureToken+'&'+switchToken,revert:'?'+departureToken
 });
}
export type Frame=Readonly<{
 route:string;ui:'dispatch'|'flight'|'paused'|'other';view:'Chase'|'other';liveQ11220:boolean;aglm:number;
 playerControlsActive:boolean;genuinePhysicalBegin:boolean;allOriginalPeersVerified:boolean;
}>;
// A hypothetical later caller must supply a separately verified native permit.
// Production action remains compiled OFF in this detached design.
export const releaseAuthorized=false;
export function openEnvelopeGate(on:boolean,dispose:()=>void){
 let phase:'stock'|'cold'|'ready'|'active'|'returned'=on?'cold':'stock';
 let oldFrames=0,disposed=false;
 const fallback=()=>{
  phase='returned';oldFrames=0;if(!disposed){disposed=true;dispose();}
 };
 return Object.freeze({
  get phase(){return phase;},
  observe(frame:Frame,exactReplayApproved:boolean){
   if(phase==='stock'||phase==='returned')return false;
   if(!exactReplayApproved||frame.route!==envelopeRoute||!frame.liveQ11220||!frame.allOriginalPeersVerified||
    !Number.isFinite(frame.aglm)||frame.aglm<35||frame.aglm>166||frame.view!=='Chase'){
    fallback();return false;
   }
   if(frame.ui==='dispatch'){
    if(phase==='active'){fallback();return false;}
    if(oldFrames<3)oldFrames++;
    phase=oldFrames===3?'ready':'cold';return false;
   }
   if(frame.ui!=='flight'||!frame.genuinePhysicalBegin){fallback();return false;}
   if(phase==='ready'||phase==='active'){phase='active';return true;}
   fallback();return false;
  },
  close(){if(phase!=='stock')fallback();},
  get canMount(){return releaseAuthorized&&phase==='active';}
 });
}
