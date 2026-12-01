type DrawResult='stock'|'not-visible'|'authored';
export type Lease={ready:()=>boolean;paint:(body:()=>void)=>DrawResult;dispose:()=>void};

/** Both candidates borrow the very same original draw. Prefer only work that
 * finished during Dispatch, never call two candidates in one world render. */
export function chooseResidentVariant(base:Lease,optional:Promise<Lease|undefined>,cancel:()=>void,
 isDispatch:()=>boolean,still:()=>boolean){
 let extra:Lease|undefined,choice:undefined|'base'|'extra',disposed=false,extraClosed=false;
 const closeExtra=()=>{if(!extraClosed){extraClosed=true;cancel();}extra?.dispose();extra=undefined;};
 const okay=(a:Lease|undefined)=>!!a?.ready();
 void optional.then(x=>{
  if(!x)return;
  if(disposed||extraClosed||choice||!isDispatch()||!still()||!okay(x)){x.dispose();return;}
  extra=x;
 }).catch(()=>{});
 const ready=()=>!disposed&&still()&&(okay(base)||choice!=='base'&&okay(extra));
 function paint(body:()=>void):DrawResult{
  if(!ready()){body();return 'stock';}
  if(!choice&&!isDispatch()){
   choice=okay(extra)?'extra':'base';
   if(choice==='base')closeExtra();
  }
  if(choice!=='base'&&okay(extra)){
   const s=extra!.paint(body);
   if(s!=='stock')return s;
   // Its original world was already rendered once. The previously proven
   // housing candidate can remain active on the next genuine frame.
   closeExtra();if(choice==='extra')choice='base';
   return okay(base)?'not-visible':'stock';
  }
  if(choice==='extra'){choice='base';closeExtra();}
  if(!okay(base)){body();return 'stock';}
  return base.paint(body);
 }
 return {ready,paint,dispose(){
  if(!disposed){disposed=true;try{base.dispose();}finally{closeExtra();}}
 }};
}
