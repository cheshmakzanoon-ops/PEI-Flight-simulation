/** Optional road footage must be prepared before a normal trusted Start;
 * it never pauses Begin or takes ownership from an already shipped Q. */
export type RoadFinishLease<F extends object,O> = Readonly<{
 ready:()=>boolean;seal:()=>boolean;offer:(f:F)=>O|undefined;close:()=>void;
}>;
const yes=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
export function makeRoadFinishSession<F extends object,O>(){
 let current:object|undefined,ctl:AbortController|undefined,lease:RoadFinishLease<F,O>|undefined,flight:F|undefined,attempted=false;
 const release=(v:RoadFinishLease<F,O>|undefined)=>{try{v?.close();}catch{/* source is not owned here */}};
 function retire(){const v=lease;lease=undefined;ctl?.abort();ctl=undefined;flight=undefined;release(v);}
 function reset(epoch:object){if(current===epoch)return;retire();current=epoch;attempted=false;}
 function warm(epoch:object,hasRoom:()=>boolean,prepare:(signal:AbortSignal,admitted:()=>boolean)=>Promise<RoadFinishLease<F,O>|undefined>){
  if(current!==epoch||attempted||!yes(hasRoom))return false;
  attempted=true;
  const x=new AbortController();ctl=x;
  const admitted=()=>current===epoch&&ctl===x&&!x.signal.aborted&&!flight&&yes(hasRoom);
  void Promise.resolve().then(()=>admitted()?prepare(x.signal,admitted):undefined).then(o=>{
   if(o&&admitted()&&yes(o.ready)){lease=o;return;}
   release(o);if(ctl===x)retire();
  }).catch(()=>{if(ctl===x)retire();});
  return true;
 }
 function start(epoch:object,f:F,allowed:boolean){
  if(current!==epoch||flight)return false;
  attempted=true;
  if(!allowed||!lease||!yes(lease.ready)||!yes(lease.seal)){retire();return false;}
  flight=f;return true;
 }
 function offer(epoch:object,f:F,allowed:()=>boolean){
  if(current!==epoch||flight!==f||!lease)return;
  if(yes(allowed))try{
   const got=lease.offer(f);if(got)return got;
  }catch{/* original road is retained */}
  retire();
 }
 return {reset,warm,start,offer,retire,cold:(epoch:object)=>current===epoch&&!attempted};
}
