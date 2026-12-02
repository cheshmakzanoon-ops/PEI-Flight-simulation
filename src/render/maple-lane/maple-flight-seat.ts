/** Draft lifecycle only. Ship nothing until exact native comparison and
 * independently reproduced ordinary/failure paths. Begin never awaits art. */
type View<F>={ready:()=>boolean;paint:(once:()=>void)=>'loaned'|'not-visible'|'stock'|'lost-after-draw';drop:()=>void;forFlight:(f:F)=>boolean};
const yes=(a:()=>boolean)=>{try{return a()===true;}catch{return false;}};
export function makeMapleFlightSeat<F extends object>(){
 type Phase='cold'|'warming'|'prepared'|'stock'|'active'|'closed';
 let phase:Phase='cold',key:object|undefined,abort:AbortController|undefined,actor:View<F>|undefined,flight:F|undefined;
 const state=()=>phase;
 function retire(){
  const v=actor;actor=undefined;flight=undefined;abort?.abort();abort=undefined;
  if(v)try{v.drop();}catch{/* source is always kept separately */}
 }
 function reset(epoch:object){
  if(key===epoch)return false;
  retire();key=epoch;phase='cold';return true;
 }
 function warm(epoch:object,permit:()=>boolean,build:(signal:AbortSignal,ready:()=>boolean)=>Promise<View<F>|undefined>){
  if(key!==epoch||phase!=='cold'||!yes(permit))return false;
  phase='warming';const ctl=new AbortController();abort=ctl;
  const allowed=()=>key===epoch&&phase==='warming'&&abort===ctl&&!ctl.signal.aborted&&yes(permit);
  void Promise.resolve().then(()=>allowed()?build(ctl.signal,allowed):undefined).then(next=>{
   const admit=allowed()&&!!next&&yes(next.ready);
   if(admit){actor=next;phase='prepared';return;}
   if(next)try{next.drop();}catch{/* no original mutation */}
   if(key===epoch&&phase==='warming'&&abort===ctl){phase='stock';retire();}
  }).catch(()=>{if(key===epoch&&phase==='warming'&&abort===ctl){phase='stock';retire();}});
  return true;
 }
 function begin(epoch:object,f:F,consent:()=>boolean){
  if(epoch!==key||phase==='closed'||phase==='active')return false;
  if(phase!=='prepared'||!actor||!yes(consent)||!yes(actor.ready)||!yes(()=>actor!.forFlight(f))){
   phase='stock';retire();return false;
  }
  phase='active';flight=f;return true;
 }
 function paint(epoch:object,f:F,allow:()=>boolean,body:()=>void){
  if(epoch!==key||phase!=='active'||!actor||flight!==f||!yes(allow)||!yes(()=>actor!.forFlight(f))){
   if(epoch===key&&phase==='active'){phase='stock';retire();}
   body();return 'stock' as const;
  }
  const chosen=actor,result=chosen.paint(body);
  if(result==='stock'||result==='lost-after-draw'){phase='stock';retire();}
  return result;
 }
 return Object.freeze({state,reset,warm,begin,paint,close(){phase='closed';retire();}});
}
