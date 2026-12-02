import type {BufferGeometry,Camera,Material,Mesh,Scene,WebGLRenderer} from 'three';
import {borrowDetachedServiceGeometry,type OlearyServiceOffer} from './geometry-offer.ts';
import {loadOlearyServicePack} from './load-service.ts';
import {uploadServiceForDirect} from './project-upload.ts';
import type {ServiceRoadPick} from './road-slot.ts';

type Upload=NonNullable<ReturnType<typeof uploadServiceForDirect>['upload']>;
type Receiver=Mesh<BufferGeometry,Material>;
type Road=Readonly<{mesh:Receiver;current:()=>boolean}>;
type Run=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:Camera;
 road:()=>Road|undefined;ground:()=>Receiver|undefined;source:()=>string|undefined;
 steady:()=>boolean;dispatch:()=>boolean;flight:()=>boolean;
}>;
type Phase='idle'|'fetching'|'cpu'|'ready'|'reserved'|'flight'|'closed';
type Owned={
 signal:AbortController;road:Road;ground:Receiver;deadline?:ReturnType<typeof setTimeout>;
 offer?:OlearyServiceOffer;upload?:Upload;
};
const safe=(read:()=>unknown)=>{try{return read()===true;}catch{return false;}};
/** An optional child of the released road. Never delays or changes ordinary Begin. */
export function makeOlearyServiceLink<F extends object>(ctx:Run){
 const {renderer,scene,camera}=ctx,gl=renderer.getContext(),canvas=renderer.domElement;
 let phase:Phase='idle',held:Owned|undefined,flight:F|undefined,drawing=false;
 const deferred=new Set<Owned>();
 const current=(h:Owned)=>held===h&&!h.signal.signal.aborted&&renderer.domElement===canvas&&
  renderer.getContext()===gl&&!gl.isContextLost()&&ctx.steady()&&h.road.current()&&ctx.ground()===h.ground;
 const hasReady=(h:Owned)=>safe(()=>current(h)&&h.offer?.live()===true&&h.upload?.current()===true);
 const dispatch=()=>safe(ctx.dispatch);
 function clearTimer(h:Owned){if(h.deadline!==undefined){clearTimeout(h.deadline);h.deadline=undefined;}}
 function free(h:Owned){
  const u=h.upload,a=h.offer;h.upload=undefined;h.offer=undefined;
  try{u?.retire();}catch{}
  try{a?.retire();}catch{}
 }
 function reset(reopen:boolean){
  const old=held;held=undefined;flight=undefined;phase=reopen?'idle':'closed';
  if(!old)return;
  clearTimer(old);old.signal.abort();
  if(drawing)deferred.add(old);else free(old);
 }
 function retireHere(h:Owned){if(held===h)reset(false);}
 function pollDispatch(){
  if(phase!=='idle'||!dispatch()||!safe(ctx.steady))return;
  let road:Road|undefined,ground:Receiver|undefined;
  try{road=ctx.road();ground=ctx.ground();}catch{return;}
  if(!road||!ground||!safe(road.current))return;
  const h:Owned=held={signal:new AbortController(),road,ground};
  phase='fetching';
  h.deadline=setTimeout(()=>retireHere(h),6500);
  const wanting=()=>phase==='fetching'&&dispatch()&&safe(()=>current(h));
  void(async()=>{
   let offer:OlearyServiceOffer|undefined;
   try{
    if(!wanting())return;
    const payload=await loadOlearyServicePack(h.signal.signal);if(!payload||!wanting())return;
    offer=await borrowDetachedServiceGeometry(h.road.mesh,h.ground,payload,{
     source:ctx.source,epoch:()=>held,eligible:()=>safe(()=>current(h)),ground:ctx.ground,
    });
    if(!offer||!wanting()||!safe(offer.live))return;
    h.offer=offer;offer=undefined;phase='cpu';
   }catch{}
   finally{
    clearTimer(h);offer?.retire();
    if(held===h&&phase==='fetching')reset(false);
   }
  })();
 }
 /** False authorizes ordinary paint only when this helper never entered it. */
 function projectDispatch(paint:()=>void){
  const h=held,a=h?.offer;
  if(phase!=='cpu'||!h||!a)return false;
  if(!dispatch()||!safe(()=>current(h)&&a.live())){retireHere(h);return false;}
  let entered=false;
  try{
   const projected=uploadServiceForDirect(renderer,scene,camera,a.candidate,()=>{entered=true;paint();},
    ()=>safe(()=>current(h)&&a.live()));
   if(!projected.upload||!dispatch()||phase!=='cpu'||!safe(()=>current(h)&&a.live())){
    projected.upload?.retire();retireHere(h);
    return entered||projected.painted;
   }
   h.upload=projected.upload;phase='ready';return true;
  }catch(error){
   retireHere(h);
   if(entered)throw error;
   return false;
  }
 }
 /** Test readiness at the existing trusted Begin, before the normal reposition. */
 function reserveBegin(real:boolean){
  const h=held;
  if(!real||phase!=='ready'||!h||!dispatch()||!hasReady(h)){reset(false);return;}
  phase='reserved';let used=false;
  return (next:F,incumbentBegan:boolean)=>{
   if(used||held!==h)return false;
   used=true;
   if(!incumbentBegan||phase!=='reserved'||!safe(ctx.flight)||!hasReady(h)){retireHere(h);return false;}
   flight=next;phase='flight';return true;
  };
 }
 function paint<T>(f:F,incumbent:(pick?:ServiceRoadPick)=>T):T{
  const h=held;
  if(drawing||phase!=='flight'||!h)return incumbent();
  if(f!==flight||!safe(ctx.flight)||!hasReady(h)){retireHere(h);return incumbent();}
  drawing=true;let borrowed=false;
  const pick=(original:BufferGeometry):BufferGeometry|undefined=>{
   if(borrowed||!drawing)return;
   const a=h.offer;
   if(!a||original!==a.sourceGeometry||!hasReady(h)||flight!==f||!safe(ctx.flight)){
    retireHere(h);return;
   }
   borrowed=true;return a.candidate;
  };
  try{return incumbent(pick);}
  finally{
   drawing=false;
   for(const old of deferred)free(old);
   deferred.clear();
  }
 }
 return {pollDispatch,projectDispatch,reserveBegin,paint,resetDispatch:()=>reset(true),retire:()=>reset(false)};
}
