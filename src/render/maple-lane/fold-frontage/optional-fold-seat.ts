/** Standalone optional lane. Never withholds the already prepared Q or R seats. */
export type DetachedAsset<O>=Readonly<{valid:(deep?:boolean)=>boolean;value:O;dispose:()=>void}>;
const yes=(test:()=>boolean)=>{try{return test()===true;}catch{return false;}};
export function makeOptionalFoldSeat<O>(parent:AbortSignal){
 const ctl=new AbortController();
 let phase:'cold'|'warming'|'primed'|'selected'|'closed'='cold',art:DetachedAsset<O>|undefined;
 const drop=(x:DetachedAsset<O>|undefined)=>{try{x?.dispose();}catch{/* optional resources only */}};
 function close(){
  if(phase==='closed')return;
  phase='closed';parent.removeEventListener('abort',close);ctl.abort();
  const before=art;art=undefined;drop(before);
 }
 if(parent.aborted)close();else parent.addEventListener('abort',close,{once:true});
 function warm(allowed:()=>boolean,build:(signal:AbortSignal,phaseOwns:()=>boolean)=>Promise<DetachedAsset<O>|undefined>){
  if(phase!=='cold'||!yes(allowed))return false;
  phase='warming';
  const isWarm=()=>phase==='warming'&&!ctl.signal.aborted&&yes(allowed);
  void Promise.resolve().then(()=>isWarm()?build(ctl.signal,isWarm):undefined).then(a=>{
   if(a&&isWarm()&&yes(()=>a.valid(true))){art=a;phase='primed';return;}
   drop(a);if(phase==='warming')close();
  }).catch(()=>{if(phase==='warming')close();});
  return true;
 }
 function begin(qRetained:boolean){
  if(phase==='selected')return qRetained;
  if(phase!=='primed'||!qRetained||!art||!yes(()=>art!.valid(true))){close();return false;}
  phase='selected';return true;
 }
 function select(){
  if(phase!=='selected'||!art)return;
  if(yes(()=>art!.valid()))return art.value;
  close();
 }
 return Object.freeze({warm,begin,select,close,state:()=>phase});
}
