/** Dispatch-only ownership of the optional geometry beside the existing
 * Georgetown broad seat. The incumbent chooses and retains its own state. */
type Candidate={current:()=>boolean;dispose:()=>void};
type Stage='idle'|'preparing'|'proof'|'ready'|'elected'|'closed';

export function broadMatteSlot<T extends Candidate>(owner:()=>object|undefined){
 let phase:Stage='idle',identity:object|undefined,candidate:T|undefined;
 const ours=()=>identity!==undefined&&owner()===identity;
 const close=()=>{
  if(phase==='closed')return;
  phase='closed';const old=candidate;candidate=undefined;identity=undefined;old?.dispose();
 };
 function prepare(actualDispatch:boolean,make:(identity:object)=>Promise<T|undefined>){
  if(phase!=='idle'||!actualDispatch)return;
  identity=owner();
  if(!identity)return;
  phase='preparing';
  const captured=identity;
  // The renderer drives this outside the renderBufferDirect/GL draw stack.
  void Promise.resolve().then(()=>phase==='preparing'&&ours()?make(captured):undefined).then(x=>{
   if(phase!=='preparing'){x?.dispose();return;}
   candidate=x;
   if(!ours()||!candidate?.current()){close();return;}
   phase='proof';
  }).catch(close);
 }
 function witness(test:(x:T)=>boolean){
  if(phase!=='proof')return false;
  const x=candidate;
  try{
   if(ours()&&x?.current()&&test(x)&&phase==='proof'&&candidate===x&&ours()&&x.current()){
    phase='ready';return true;
   }
  }catch{ /* Retire only this optional owner. */ }
  close();return false;
 }
 function begin(incumbentAccepted:boolean){
  if(phase!=='ready'||!incumbentAccepted||!ours()||!candidate?.current()){
   close();return false;
  }
  phase='elected';return true;
 }
 return {prepare,witness,begin,close,phase:()=>phase,prepared:()=>phase==='proof'?candidate:undefined,
  active:()=>{
   if(phase!=='elected')return;
   if(!ours()||!candidate?.current()){close();return;}
   return candidate;
  }
 };
}

/** Only the scoped Q native submission can confirm a write. A failure after
 * a B write schedules incumbent retry in the next frame, not a depth/color
 * overlay. A lapsed renderer contract does not authorize an A retry either. */
export function broadMatteDraw(
 submit:(report:{check:()=>boolean;wrote:()=>void})=>boolean,
 stillOpticallySafe:()=>boolean,
 incumbent:()=>void,
 retire:()=>void,
){
 let wrote=false,multiple=false;
 let good=false;
 try{
  good=submit({
   check:()=>!wrote&&stillOpticallySafe(),
   // Call immediately before forwarding a checked native draw. A driver
   // exception after forwarding still forbids a second different writer.
   wrote:()=>{multiple||=wrote;wrote=true;}
  });
 }catch{good=false;}
 if(good&&wrote&&!multiple)return 'new';
 retire();
 if(wrote)return 'retired';
 if(!stillOpticallySafe())return 'unavailable';
 incumbent();
 return 'incumbent';
}
