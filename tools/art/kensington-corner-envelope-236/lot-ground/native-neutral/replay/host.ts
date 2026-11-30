import {PerspectiveCamera,Scene,ShaderMaterial,Texture,WebGLRenderer}from'three';
import {forkLiveShaderUniforms}from'../live-shader-uniforms.ts';
import type {GroundOffer}from'../kensington/ground-owner.ts';
import {exactSearch,dispatch,live,firstV3Advancing,motionSame,type Frame}from'./contract.ts';
import {capture,handleIDs,fullOpaque,requireExact,samePaint,words,type NativePass}from'./neutral-native.ts';
import {spliceLotGround,LOT_GROUND,type GroundSource}from'./lot-ground.ts';
import {prepareV3Receiver,observeV3Receiver,describeV3Receiver,type V3ReceiverEpoch}from'./receiver-epoch.ts';
import {CHART_GZIP_BASE64}from'./chart.generated.ts';
import vRef from './ground.vert?raw';
import fRef from './ground.frag?raw';

const expected=Object.freeze({vertexShader:vRef,fragmentShader:fRef});
const GAIN_ZERO=Object.freeze({value:0 as const});
const phaseNames=['cold','queued','checking','ready','armed','flight','busy','complete','hold','closed'] as const;
type Phase=typeof phaseNames[number];
const utf=new TextEncoder();
async function hash(b:Uint8Array){
 const data=Uint8Array.from(b);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
}
function base64(a:Uint8Array){
 let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s);
}
async function chart(){
 const bytes=Uint8Array.from(atob(CHART_GZIP_BASE64),c=>c.charCodeAt(0));
 requireExact(bytes.length===4605,'wrong compressed sealed chart size');
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),reader=stream.getReader();
 const payload=new Uint8Array(262144);let n=0,done=false;
 try{
  for(;;){
   const q=await reader.read();if(q.done){done=true;break;}
   requireExact(n+q.value.length<=payload.length,'oversized sealed chart');
   payload.set(q.value,n);n+=q.value.length;
  }
 }finally{if(!done)await reader.cancel().catch(()=>{});reader.releaseLock();}
 requireExact(n===payload.length,'short sealed chart');
 return payload;
}
type View=Readonly<{r:WebGLRenderer;s:Scene;c:PerspectiveCamera;offer:()=>GroundOffer|undefined;frame:()=>Frame;href:string}>;
type GroundProof=Awaited<ReturnType<typeof prepareV3Receiver>>;
function materialSnapshot(m:ShaderMaterial){
 const fields=['side','visible','colorWrite','transparent','blending','depthWrite','depthTest','depthFunc','alphaTest','alphaHash',
  'alphaToCoverage','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','stencilWrite','fog','lights','toneMapped',
  'clippingPlanes','premultipliedAlpha','glslVersion','forceSinglePass','allowOverride',
  'customProgramCacheKey','onBeforeCompile','onBeforeRender','uniformsGroups','version','vertexShader','fragmentShader','name'] as const;
 const record=m as unknown as Record<(typeof fields)[number],unknown>,base=fields.map(x=>record[x]),defs=m.defines,
  flat=Object.entries(defs).flat(),u=m.uniforms,declared=Object.entries(u).flat();
 return ()=>words(fields.map(x=>record[x]),base)&&m.defines===defs&&words(Object.entries(defs).flat(),flat)&&
  u===m.uniforms&&words(Object.entries(u).flat(),declared)&&m.uniformsGroups.length===0;
}
function allowedState(m:ShaderMaterial){
 const base=ShaderMaterial.prototype;
 return m.constructor===ShaderMaterial&&!m.transparent&&m.depthWrite&&m.depthTest&&m.colorWrite&&
  !m.alphaToCoverage&&!m.alphaTest&&!m.alphaHash&&!m.polygonOffset&&!m.stencilWrite&&
  !m.lights&&!m.fog&&!m.clippingPlanes&&!m.uniformsGroups.length&&
  m.onBeforeCompile===base.onBeforeCompile&&m.customProgramCacheKey===base.customProgramCacheKey&&m.onBeforeRender===base.onBeforeRender;
}
function buildZero(m:ShaderMaterial,proof:GroundProof){
 requireExact(allowedState(m)&&Object.keys(proof.uniforms).every(k=>!(k in m.uniforms)),'foreign CPU material or hook');
 const oldState=materialSnapshot(m);
 const source=spliceLotGround({vertexShader:m.vertexShader,fragmentShader:m.fragmentShader});
 requireExact(source,'could not bind exact current old CPU shader scope');
 const textures=Object.values(m.uniforms).map(u=>u.value).filter(t=>t instanceof Texture).map(t=>
  ({t,source:t.source,rev:t.version,sourceRev:t.source.version,wire:t.source.data}));
 const shader=forkLiveShaderUniforms(m,{...proof.uniforms,kgLotGain:GAIN_ZERO});
 try{
  shader.vertexShader=source.vertexShader;
  shader.fragmentShader=source.fragmentShader;
  requireExact(shader.name===m.name&&shader.vertexShader===m.vertexShader&&oldState()&&textures.every(x=>
   x.t.version===x.rev&&x.t.source===x.source&&x.source.version===x.sourceRev&&x.source.data===x.wire),
   'cloned or altered an original stock texture/source');
  const zeroState=materialSnapshot(shader);
  const still=()=>oldState()&&zeroState()&&shader.uniforms.kgLotGain===GAIN_ZERO&&Object.is(shader.uniforms.kgLotGain.value,0)&&
   Object.entries(m.uniforms).every(([n,u])=>shader.uniforms[n]===u);
  return {shader,still};
 }catch(e){shader.dispose();throw e;}
}
export function makeV3LotGroundNeutral(x:View){
 if(x.href!==location.href||!exactSearch(location.search))return;
 const untrusted=x.r.getContext();if(!(untrusted instanceof WebGL2RenderingContext)||!crypto?.subtle)return;
 const gl:WebGL2RenderingContext=untrusted,{r,s,c}=x,ids=handleIDs(),advancing=firstV3Advancing(),anchor=r.renderBufferDirect;
 let phase:Phase='cold',proof:GroundProof|undefined,zero:ReturnType<typeof buildZero>|undefined,owner:GroundOffer|undefined;
 let history:NativePass[]=[],message='',cut:Frame|undefined,accepted=false,dispatchOriginal=false;
 let epoch:V3ReceiverEpoch|undefined,oldProof:GroundProof['sha']|undefined;
 const chronology:Readonly<{event:string;detail:string|null;route?:Frame;hrefCurrent:boolean;
  worldOfferPresent?:boolean;receiver?:ReturnType<typeof describeV3Receiver>;readError?:string}>[]=[];
 const report=(event:string,detail?:string)=>{
  if(chronology.length>=16)return;
  const hrefCurrent=x.href===location.href;
  try{
   const q=x.frame(),live=x.offer();
   chronology.push(Object.freeze({event,detail:detail??null,route:Object.freeze({...q,vit:Object.freeze(Array.from(q.vit))}),
    hrefCurrent,worldOfferPresent:!!live,receiver:describeV3Receiver(live??owner)}));
  }catch(e){chronology.push(Object.freeze({event,detail:detail??null,hrefCurrent,readError:String(e)}));}
 };
 const href=()=>x.href===location.href&&exactSearch(location.search)&&r.getContext()===gl&&!gl.isContextLost();
 const clear=()=>{zero?.shader.dispose();zero=undefined;proof?.dispose();proof=undefined;};
 const hold=(reason:string)=>{phase='hold';message=reason;report('hold',reason);clear();};
 const offerOK=()=>{
  if(!owner?.current())return false;
  const q=x.offer();
  return !!q&&q.mesh===owner.mesh&&q.geometry===owner.geometry&&q.material===owner.material&&q.current();
 };
 const fault=()=>{
  if(!href())return 'literal URL/context changed';
  if(!epoch||!owner)return 'no observed old receiver epoch';
  const bad=epoch.why(x.offer());if(bad)return bad;
  if(!offerOK())return 'live offer no longer the original registry owner';
  if(!proof||zero?.still()!==true)return 'missing exact old chart/gain-zero draft integrity';
 };
 const ready=()=>!fault();
 const queuable=()=>href()&&dispatch(x.frame());
 const queue=()=>{
  if(phase!=='cold')return false;
  if(!queuable()){report('refused-queue','not exact old Dispatch/raster');return false;}
  phase='queued';report('queued');return true;
 };
 const arm=()=>{
  if(phase!=='ready')return false;
  const bad=fault();if(bad||!dispatch(x.frame())){hold(bad??'left original ready Dispatch');return false;}
  phase='armed';report('armed');return true;
 };
 /** Invoke only after V3's existing successful detailed Begin. The
  * pre-event snapshot comes from the original synchronous click path. */
 const begin=(trusted:boolean,before:Frame)=>{
  if(phase!=='armed')return;
  if(!trusted||!dispatch(before)||!ready()){hold('no accepted genuine V3 detailed Begin');return;}
  accepted=true;phase='flight';report('trusted-detailed-begin');
 };
 const close=()=>{if(phase==='complete'||phase==='hold')return;phase='closed';clear();};
 function paint(render:()=>boolean):boolean{
  if(phase==='queued'){
   const first=x.frame();
   if(!dispatch(first)||!href()){hold('left the exact ready Dispatch before old physical source');return render();}
   owner=x.offer();
   if(!owner?.current()){hold('no current exact original V3 terrain offer');return render();}
   const oldOffer=owner,inspect=observeV3Receiver(oldOffer);
   if(!inspect.ok){hold(inspect.reason);return render();}
   const heldEpoch=epoch=inspect.epoch;
   const holds=()=>href()&&dispatch(x.frame())&&offerOK()&&!heldEpoch.why(x.offer());
   report('cpu-observed-before-native');
   const original=capture({r,gl,s,c,offer:oldOffer,original:expected,render,ids,holds,anchor,epoch:heldEpoch},'dispatch-old');
   history=[original];
   if(original.errors.length||!original.leaf||!holds()){
    hold(original.errors[0]??heldEpoch.why(x.offer())??'old V3 dispatch floor did not link/prove');
    return original.rendered;
   }
   dispatchOriginal=true;phase='checking';report('native-original-enrolled');
   const observed=original.leaf;
   // Exact old source and CPU-active/native VBO+EBO bytes from THIS draw,
   // not a historical signature offered as a live grant.
   void chart().then(data=>prepareV3Receiver(heldEpoch,x.offer,observed.buffers,observed.source,data))
   .then(q=>{
    if(phase!=='checking'){q.dispose();return;}
    if(!holds()){q.dispose();hold(heldEpoch.why(x.offer())??'route/owner lost after exact cold hashes');return;}
    proof=q;oldProof=q.sha;
    try{zero=buildZero(oldOffer.material,q);const err=fault();if(err)throw Error(err);phase='ready';report('cold-accepted');}
    catch(e){hold(String(e));}
   }).catch(e=>{if(phase==='checking')hold(String(e));});
   return original.rendered;
  }
  if(phase!=='flight')return render();
  const now=x.frame();
  const lost=fault();
  if(lost||!live(now)||!accepted){hold(lost??'original V3 route/raster/view/input no longer eligible');return render();}
  const next=advancing.see(now);
  if(next==='lost'){hold('missed immutable first advancing V3 aperture');return render();}
  if(next==='wait')return render();
  const warm=history[0]?.leaf?.buffers;
  if(!owner||!zero||!proof||!epoch||!warm){hold('no ready current original lease');return render();}
  const q=owner,z=zero,p=proof,d=epoch;
  const held=()=>ready()&&p.stockNormalStill()&&motionSame(x.frame(),now);
  const take=(label:string,neutral=false)=>capture({r,gl,s,c,offer:q,original:expected,render,ids,holds:held,anchor,
   epoch:d,warmBuffers:warm},label,neutral?{m:z.shader,source:p.linkedReference,mask:p.uniforms.kgLotMask.value}:undefined);
  phase='busy';cut=now;report('first-actual-cut');
  let restored=false;let failure='';
  try{
   const a=take('original');history.push(a);
   requireExact(!a.errors.length&&!!a.leaf&&a.rendered&&fullOpaque(a.capture)&&held(),a.errors[0]??'invalid original V3 ground paint');
   requireExact(a.queue.filter(x=>x.lot&&x.method==='drawArrays'&&words(x.args,[4,0,882])).length===1&&
    a.queue.filter(x=>x.method==='drawElements'&&words(x.args,[4,28584,5123,0])).length===1,
    'unmodified original V3 house and residual role absent');
   const b=take('gain-zero',true);history.push(b);
   requireExact(samePaint(a,b,true),b.errors[0]??'native gain-zero neutral or co-owner mismatch');
  }catch(e){failure=String(e);}
  finally{
   // A live proof failure never leaves the alternate or its partial
   // frame displayed. The original V3 renderer path is redrawn.
   try{
    const a=history.find(t=>t.label==='original');
    const c=take('restore');
    history.push(c);restored=c.rendered;
    if(c.errors.length){restored=render();failure||=c.errors[0];}
    if(!a||!samePaint(a,c,false)||!held())failure||='exact V3 original pose/pixels/owner not restored';
   }catch(e){failure||=String(e);restored=render();}
  }
  if(failure)hold(failure);
  else{phase='complete';report('complete');clear();}
  return restored;
 }
 const status=()=>Object.freeze({phase,message,dispatchOriginal,trustedDetailedBegin:accepted,
  cut:cut?{...cut,vit:Array.from(cut.vit),before:advancing.before()}:undefined,knownPhases:history.map(x=>x.label),
  zeroDraws:history.reduce((n,x)=>n+x.submittedZero,0),everPositive:false,oldProof,
  chronologicalCustody:Object.freeze(chronology.slice())});
 async function receipt(){
  if(!['complete','hold','closed'].includes(phase))return;
  return {scope:'private exact V3 existing house/hero and only gain-zero ground comparator; no authorized art',
   v3Reference: '584d5711e992ab324271f04ab102b1b7e4a2fae47cb2396aa078773b61bf3cca',
   artSource: 'ce38ece933bf4540def8d705bcc21bd8f41cfc34268d729c126b26ced6d1d212',
   currentContextIDsOnly:true,archiveNoAuthority:true,...status(),chartSHA256:LOT_GROUND.chartSHA256,
   stages:await Promise.all(history.map(async h=>{
    const row=h.leaf,text=h.observedSource;
    return {label:h.label,errors:h.errors.slice(),submittedZero:h.submittedZero,visibleV3:h.rendered,
     physicalRgbaSHA256:h.capture?await hash(h.capture):undefined,pose:h.pose,raster:h.raster,chartUpload:h.chartUpload,
     queue:h.queue,actualSource:text?{V:await hash(utf.encode(text.vertexShader)),F:await hash(utf.encode(text.fragmentShader))}:undefined,
     owner:row?{...row,source:undefined,buffers:await Promise.all(row.buffers.map(async({raw,...rest})=>({...rest,bytes:raw.length,sha256:await hash(raw)})))}:undefined};
   }))};
 }
 const raw=(label:string)=>{
  const p=history.find(x=>x.label===label);
  return p?.capture?base64(p.capture):undefined;
 };
 const nativeSource=(label:string)=>{
  const p=history.find(x=>x.label===label)?.observedSource;
  return p?{vertexShader:p.vertexShader,fragmentShader:p.fragmentShader}:undefined;
 };
 const nativeLane=(label:string,name:string)=>{
  const p=history.find(x=>x.label===label)?.leaf?.buffers.find(x=>x.name===name);
  return p?base64(p.raw):undefined;
 };
 return Object.freeze({queue,arm,begin,close,paint,status,receipt,raw,nativeSource,nativeLane});
}
