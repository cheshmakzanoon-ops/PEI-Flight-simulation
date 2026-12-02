/** Preparation may finish during Dispatch, never after the existing Start. */
type Offer=Readonly<{current:()=>boolean;release:()=>void}>;
export function cleanReturnOption<T extends Offer>(){
 let phase:'open'|'sealed'|'closed'='open', pending:T|undefined;
 const signal=new AbortController();
 const release=(p:T)=>{try{p.release();}catch{/* a child cleanup must not invalidate the original Cover */}};
 const drop=()=>{const p=pending;pending=undefined;if(p)release(p);};
 const current=(p:T)=>{try{return p.current()===true;}catch{return false;}};
 return {
  signal:signal.signal,
  open:()=>phase==='open',
  receive(p:T){
   if(phase!=='open'||pending||!current(p)){release(p);return false;}
   pending=p;return true;
  },
  arm(ok:boolean){
   if(phase!=='open')return;
   phase='sealed';
   if(!ok||!pending||!current(pending)){signal.abort();drop();}
  },
  selected(){
   if(phase!=='sealed'||!pending)return;
   if(current(pending))return pending;
   signal.abort();drop();
  },
  close(){
   if(phase==='closed')return;
   phase='closed';signal.abort();drop();
  },
 };
}
