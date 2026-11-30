import {envelopeRoute} from './product-option.ts';

/** Default finish can only be considered in the clean Standard world.
 * Keep every explicit scenery, legacy or diagnostic combination on its
 * existing path. The optional diagnostics flag observes but changes no art. */
export function standardEnvelopeSearch(search:string){
 const bare=search.startsWith('?')?search.slice(1):search;
 if(!bare)return true;
 const words=bare.split('&');
 if(new Set(words).size!==words.length)return false;
 const site='departure='+envelopeRoute, diag=(t:string)=>t==='diagnostics'||t==='diagnostics=1';
 return words.every(t=>t===site||diag(t))&&words.filter(diag).length<=1;
}
export type StandardEnvelopeActivation={trusted:boolean; dispatch:boolean; selected:boolean; exactSite:boolean};
export function mayTryStandardEnvelope(a:StandardEnvelopeActivation){
 return a.trusted&&a.dispatch&&a.selected&&a.exactSite;
}

/** Start immediately even if the optional stock-compatible finish is late.
 * A late download can only join after a new return to Dispatch. */
export class StandardEnvelopeAttempt {
 private request=0;
 private stage:'off'|'requested'|'consumed'='off';
 requestInDispatch(){
  if(this.stage!=='off')return;
  this.stage='requested';
  return ++this.request;
 }
 canAttach(token:number){return this.stage==='requested'&&this.request===token;}
 consume(){this.stage='consumed';}
 leaveDispatch(){this.stage='off';}
 get state(){return this.stage;}
}
