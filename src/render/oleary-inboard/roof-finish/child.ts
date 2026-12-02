/** Independently abortable optional child. Can never arm/rearm or block its incumbent A. */
export type ChildReady<R>={readonly value:R;alive():boolean;dispose():void};
const yes=(p:()=>boolean)=>{try{return p()===true;}catch{return false;}};
const drop=<R>(v:ChildReady<R>|undefined)=>{try{v?.dispose();}catch{/* optional resources only */}};
export function optionalRoofChild<F extends object,R>(parent:AbortSignal,proof:()=>boolean,ms=5200){
 type Epoch='idle'|'warming'|'ready'|'reserved'|'flying'|'closed';
 let phase:Epoch='idle',ctl:AbortController|undefined,offer:ChildReady<R>|undefined,chosen:F|undefined;
 const current=()=>!parent.aborted&&yes(proof);
 function close(){
  if(phase==='closed')return;
  phase='closed';chosen=undefined;
  parent.removeEventListener('abort',close);
  const c=ctl;ctl=undefined;c?.abort();
  const z=offer;offer=undefined;drop(z);
 }
 if(parent.aborted)close();else parent.addEventListener('abort',close,{once:true});
 function warm(dispatch:()=>boolean,load:(s:AbortSignal,ready:()=>boolean)=>Promise<ChildReady<R>|undefined>){
  if(phase!=='idle'||!current()||!yes(dispatch))return false;
  phase='warming';const c=ctl=new AbortController();
  const permit=()=>phase==='warming'&&ctl===c&&!c.signal.aborted&&current()&&yes(dispatch);
  const timeout=setTimeout(()=>{if(ctl===c&&phase==='warming')close();},ms);
  // Never run an optional import/link synchronously or make A await B.
  void Promise.resolve().then(async()=>{
   let x:ChildReady<R>|undefined;
   try{
    if(!permit())return;
    x=await load(c.signal,permit);
    if(!x||!permit()||!yes(x.alive))return;
    offer=x;x=undefined;phase='ready';ctl=undefined;
   }catch{/* Optional 404/late/malformed link failure is never incumbent failure. */}
   finally{clearTimeout(timeout);drop(x);if(ctl===c)close();}
  });
  return true;
 }
 function reserve(){
  const a=offer;
  if(phase!=='ready'||!a||!current()||!yes(a.alive)){close();return;}
  phase='reserved';
  let spent=false;
  return (f:F)=>{
   if(spent)return false;spent=true;
   if(phase!=='reserved'||offer!==a||!current()||!yes(a.alive)){close();return false;}
   chosen=f;phase='flying';return true;
  };
 }
 function forDraw(f:F):R|undefined{
  if(phase!=='flying')return;
  const a=offer;
  if(chosen!==f||!a||!current()||!yes(a.alive)){close();return;}
  return a.value;
 }
 return Object.freeze({close,warm,reserve,forDraw,state:()=>phase});
}
