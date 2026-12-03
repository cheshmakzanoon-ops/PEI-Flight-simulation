type OptionalFinish=Readonly<{arm:()=>boolean;current:()=>boolean;dispose:()=>void}>;
const yes=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
const release=(s:OptionalFinish|undefined)=>{
 if(s)try{s.dispose();}catch{/* The incumbent finish must remain usable. */}
};
/** Own only the additional material. A road can keep its original lease
 * whether or not its optional material arrives, links, or still matches. */
export function compoundElection<T extends OptionalFinish>(){
 let stage:'dispatch'|'elected'|'closed'='dispatch';
 let candidate:T|undefined;
 const close=()=>{
  stage='closed';
  const s=candidate;candidate=undefined;release(s);
 };
 const accept=(next:T|undefined,present:()=>boolean)=>{
  if(!next)return false;
  if(stage!=='dispatch'||candidate||!yes(present)||!yes(next.arm)){
   if(next!==candidate)release(next);
   return false;
  }
  candidate=next;return true;
 };
 const latch=(present:()=>boolean)=>{
  if(stage!=='dispatch')return false;
  if(!candidate||!yes(present)||!yes(candidate.arm)){close();return false;}
  stage='elected';return true;
 };
 const current=()=>{
  if(stage!=='elected')return;
  if(candidate&&yes(candidate.current))return candidate;
  close();return undefined;
 };
 return Object.freeze({accept,latch,current,close});
}
