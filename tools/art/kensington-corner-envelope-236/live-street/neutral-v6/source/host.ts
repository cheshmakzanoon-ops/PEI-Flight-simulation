import type {BufferGeometry,Camera,Material,Scene,WebGLRenderer} from 'three';
import {LIVE_SCOPE,type Epoch,type Lane,type NativeProof,prepareKensingtonStreet} from './street/renderer.ts';
import {LANES,coldLeaf,currentTextureOwners,eligibleSteadyLeaf,freezeProfiles,rasterCap,same,samePhysical,sha,shaText,type Leaf,type Profiles,type References,type Study} from './native-evidence.ts';
import {observeInactiveAggregate,type AggregateEpoch,type AggregateObserver} from './aggregate-bind.ts';
type Street=Awaited<ReturnType<typeof prepareKensingtonStreet>>;
export type Phase='original'|'zero-road'|'zero-ground'|'restored';
const phaseNames:readonly Phase[]=['original','zero-road','zero-ground','restored'];
type Direct=WebGLRenderer['renderBufferDirect'];
type Slot=Parameters<Direct>;
const commands=['clear','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'] as const;
type Cmd=typeof commands[number];
type APIs=Record<Cmd,(...a:number[])=>void>;
type Row=Readonly<{name:Cmd;args:number[];slot:number[]|null;native:(number|boolean)[];lane:Lane|undefined;
 program:number;vao:number;clear?:number[]}>;
type Arm=Readonly<{name:Phase;rows:readonly Row[];raw?:Uint8Array;error?:string;leaves:Partial<Record<Lane,Leaf>>}>;
type Frame=Readonly<{stamp:()=>readonly(number|string|boolean)[];holds:()=>boolean;draw:()=>void}>;
export type IndependentGo=Readonly<{receiptSHA256:string;review:string;lanes:readonly Lane[]}>;
type Stage='idle'|'running'|'checking'|'evidence-only'|'held'|'closed';
const fmt=(e:unknown)=>e instanceof Error?e.message:String(e);
const key=(x:object|null|undefined)=>{
 if(!x)return 0;
 if(!ids.has(x))ids.set(x,++last);
 return ids.get(x)!;
};
const ids=new WeakMap<object,number>();let last=0;
const immutable=<X,>(x:X):X=>{
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){
  Object.freeze(x);for(const value of Object.values(x as Record<string,unknown>))immutable(value);
 }
 return x;
};
const matchStudy=(a:ReturnType<Street['study']>,b:Study)=>a?.object===b.object&&a.original===b.original&&a.alternate===b.alternate;
const materialProgram=(r:WebGLRenderer,m:Material)=>(r.properties.get(m) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
const suitable=(e:Epoch,g:WebGL2RenderingContext)=>
 e.route==='kensington-broadway-low'&&e.view===3&&e.flying===true&&e.selected===true&&e.opted===true&&
 e.renderer.getContext()===g&&e.renderer.getRenderTarget()===null&&!e.scene.overrideMaterial&&
 !e.renderer.xr.isPresenting&&!e.renderer.shadowMap.enabled&&rasterCap(g);
function shaPixelsRaw(a:Uint8Array){
 if(a.length!==1200*760*4)throw Error('incomplete raw native readback');
 for(let i=3;i<a.length;i+=4)if(a[i]!==255)throw Error('not a fully opaque trusted original canvas');
 return sha(a);
}
function sameRaw(a:Uint8Array,b:Uint8Array){
 return a.length===b.length&&a.every((x,i)=>x===b[i]);
}
function renderWitness(e:Epoch,g:WebGL2RenderingContext,studies:Record<Lane,Study>,p:Profiles,phase:Phase,draw:()=>void,epoch:AggregateEpoch):Arm{
 const r=e.renderer,leaf=r.renderBufferDirect,x=g as unknown as APIs;
 const base=Object.fromEntries(commands.map(k=>[k,x[k]])) as APIs;
 if(commands.some(n=>typeof base[n]!=='function'))return {name:phase,rows:[],leaves:{},error:'native calls unavailable'};
 const want:Lane|undefined=phase==='zero-road'?'road':phase==='zero-ground'?'ground':undefined;
 const rows:Row[]=[],leaves:Partial<Record<Lane,Leaf>>={};
 let error:string|undefined,slot:Slot|undefined,begun=false,aggregate:AggregateObserver|undefined;
 const bad=(x:string)=>{error??=x;};
 const flags=()=>[g.isEnabled(g.DEPTH_TEST),!!g.getParameter(g.DEPTH_WRITEMASK),g.isEnabled(g.CULL_FACE),g.isEnabled(g.BLEND),
  g.isEnabled(g.SAMPLE_ALPHA_TO_COVERAGE),g.isEnabled(g.POLYGON_OFFSET_FILL),g.isEnabled(g.SCISSOR_TEST),
  Number(g.getParameter(g.DEPTH_FUNC)),Number(g.getParameter(g.BLEND_SRC_RGB)),Number(g.getParameter(g.BLEND_DST_RGB)),
  Number(g.getParameter(g.BLEND_SRC_ALPHA)),Number(g.getParameter(g.BLEND_DST_ALPHA))];
 const owner=():Lane|undefined=>slot&&LANES.find(k=>slot![4]===studies[k].object);
 const wrapper=Object.fromEntries(commands.map(name=>[name,function(this:WebGL2RenderingContext,...args:number[]){
  if(this!==g||x[name]!==wrapper[name])throw Error('foreign native callback entered');
  const id=owner(),alt=!!id&&slot?.[3]===studies[id].alternate;
  const defaultTarget=g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)===null;
  if(id){
   try{
    if(slot?.[0]!==e.camera||slot[1]!==e.scene||slot[2]!==studies[id].object.geometry||
       slot[5]!==null||name!==LIVE_SCOPE.owners[id].command.type||!same(args,LIVE_SCOPE.owners[id].command.args)||
       !!leaves[id]||!defaultTarget)throw Error('unknown original sorted/native owner command '+id);
    if(!aggregate?.still())throw Error('original sampler routing observer lost');
    leaves[id]=coldLeaf(g,r,e.camera,studies[id],id,alt,p,aggregate);
   }catch(e){bad(fmt(e));if(alt)return;}
  }
  if(alt)begun=true;
  if(!defaultTarget||rows.length>600)bad('unsupported framebuffer or native frame complexity');
  const row:Row={name,args,slot:slot?[key(slot[0]),key(slot[1]),key(slot[2]),key(id?studies[id].original:slot[3]),key(slot[4]),key(slot[5])]:null,
    native:name==='clear'?[...Array.from(g.getParameter(g.COLOR_WRITEMASK) as boolean[]),
     !!g.getParameter(g.DEPTH_WRITEMASK),g.isEnabled(g.SCISSOR_TEST)]:flags(),lane:id,
    program:name==='clear'?0:key(g.getParameter(g.CURRENT_PROGRAM)),vao:name==='clear'?0:key(g.getParameter(g.VERTEX_ARRAY_BINDING)),
    ...(name==='clear'?{clear:[...(g.getParameter(g.COLOR_CLEAR_VALUE) as Float32Array),Number(g.getParameter(g.DEPTH_CLEAR_VALUE))]}:{})};
  rows.push(row);Reflect.apply(base[name],g,args);
 }])) as APIs;
 const tap:Direct=function(this:WebGLRenderer,...a:Slot){
  if(r.renderBufferDirect!==tap||this!==r){bad('foreign render callback overwritten');Reflect.apply(leaf,this,a);return;}
  const old=slot;
  r.renderBufferDirect=leaf;
  try{
   const stage=want&&studies[want],isAlt=!!stage&&a[0]===e.camera&&a[1]===e.scene&&a[2]===stage.object.geometry&&
    a[3]===stage.original&&a[4]===stage.object&&a[5]===null&&!leaves[want!];
   if(!isAlt){slot=a;Reflect.apply(leaf,this,a);return;}
   if(begun){bad('duplicate alternate driver call suppressed');slot=a;Reflect.apply(leaf,this,a);return;}
   const put:Slot=[a[0],a[1],a[2],stage.alternate,a[4],a[5]];slot=put;
   try{Reflect.apply(leaf,this,put);}
   catch(e){bad(fmt(e));}
   if(!begun){
    // No alternate submitted. Only this original sorted leaf is allowed to
    // fall back, and the comparison is still a terminal HOLD.
    bad('zero candidate did not issue');slot=a;Reflect.apply(leaf,this,a);
   }
  }finally{
   slot=old;
   if(r.renderBufferDirect===leaf)r.renderBufferDirect=tap;else bad('unknown renderer callback replacement');
  }
 };
 let raw:Uint8Array|undefined;
 try{
  try{aggregate=observeInactiveAggregate(r,g,()=>slot?.[4]===studies.road.object?slot[3]:undefined,epoch);}
  catch(e){bad(fmt(e));draw();return {name:phase,rows,leaves,error};}
  for(const k of commands)x[k]=wrapper[k];
  r.renderBufferDirect=tap;draw();
  if(r.renderBufferDirect!==tap||commands.some(n=>x[n]!==wrapper[n])||!aggregate.still())bad('foreign callback lost');
  if(!suitable(e,g)||g.getError()!==g.NO_ERROR)bad('native raster/readback continuity lost');
  if(!LANES.every(k=>leaves[k]?.alternate===(k===want)))bad('missing original or required zero draw');
  const readback=new Uint8Array(1200*760*4);
  if(g.getParameter(g.PIXEL_PACK_BUFFER_BINDING)!==null||g.getParameter(g.PACK_ALIGNMENT)!==4)
   bad('foreign readback storage');
  else {
   g.readPixels(0,0,1200,760,g.RGBA,g.UNSIGNED_BYTE,readback);
   if(g.getError()!==g.NO_ERROR)bad('actual physical RGBA readback failed');else raw=readback;
  }
 }catch(e){bad(fmt(e));}
 finally{
  if(r.renderBufferDirect===tap)r.renderBufferDirect=leaf;
  for(const k of commands)if(x[k]===wrapper[k])x[k]=base[k];
  aggregate?.close();
 }
 const clear=rows.filter(r=>r.name==='clear');
 if(clear.length!==1||rows[0]!==clear[0]||!same(clear[0]?.args??[],[g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT]))
  bad('missing actual first default color/depth/stencil clear');
 return {name:phase,rows,raw,error,leaves};
}
function sameTrace(a:readonly Row[],b:readonly Row[],allowed:Lane|undefined){
 if(a.length!==b.length)return false;
 return a.every((q,i)=>{
  const r=b[i];
  const affected=allowed&&q.lane===allowed;
  return q.name===r.name&&q.lane===r.lane&&same(q.args,r.args)&&same(q.native,r.native)&&
   same(q.slot??[],r.slot??[])&&same(q.clear??[],r.clear??[])&&
   (affected||q.program===r.program&&q.vao===r.vao);
 });
}
async function compact(a:Arm){
 if(!a.raw||a.error)throw Error(a.error??'missing raw native capture');
 const lanes=await Promise.all(LANES.map(async k=>{
  const l=a.leaves[k];if(!l)throw Error('no attested linked leaf for '+k);
  const bs=await Promise.all(l.binds.map(async b=>{
   if(!b.raw||await sha(b.raw)!==b.sha)throw Error('actual GPU lane byte digest differs: '+k+'/'+b.name);
   return {name:b.name,handle:key(b.handle),index:b.index,type:b.type,stride:b.stride,size:b.size,normalized:b.normalized,
    bytes:b.length,sha256:b.sha};
  }));
  const v=await shaText(l.source.vertex),f=await shaText(l.source.fragment);
  return {lane:k,alternate:l.alternate,program:key(l.program),vao:key(l.vao),
   actualSource:{vertex:v,fragment:f},eyeABI:l.eyeABI,matrices:l.matrices,raster:l.raster,buffers:bs,
   samplers:l.samplers.map(s=>({name:s.name,unit:s.unit,handle:key(s.handle),kind:s.kind,params:s.config,
    ...(s.kind==='r187-inactive-aggregate'?{route:s.route,nativeGain:0}:
     {source:key(s.source),texture:key(s.texture),version:s.revision,sourceVersion:s.sourceRevision})})),
   stockNumericalUniformsSHA256:await shaText(JSON.stringify(l.scalars,(_k,v)=>Object.is(v,-0)?{signedNegativeZero:true}:v))};
 }));
 return {phase:a.name,rawBottomUpRGBASHA256:await shaPixelsRaw(a.raw),oldOrdinaryNativeQueueSHA256:await shaText(JSON.stringify(a.rows)),lanes,
  commands:a.rows.length};
}
type Result=Readonly<{schema:string;status:'evidence-only';receiptSHA256:string;phases:Awaited<ReturnType<typeof compact>>[];
 frameStamp:readonly(number|string|boolean)[];nativeOwnsArchivedReceipt:false;visibleCandidate:false}>;
export async function createKensingtonNeutralHost(street:Street,ref:References,independent:(p:IndependentGo,r:Result)=>boolean){
 const profiles=await freezeProfiles(ref);
 let state:Stage='idle',hold:string|undefined,task:Promise<Result|undefined>|undefined;
 let arms:Arm[]=[];let result:Result|undefined,captured:Epoch|undefined,actualGL:WebGL2RenderingContext|undefined,
 delegate:Direct|undefined,seat:Record<Lane,Study>|undefined,liveGrant:IndependentGo|undefined;
 function fail(x:string){if(state!=='closed'){hold=x;state='held';}}
 const closed=()=>state==='closed';
 function ready(e:Epoch){
  return !!captured&&!!actualGL&&!!delegate&&!!seat&&e.renderer===captured.renderer&&e.scene===captured.scene&&e.camera===captured.camera&&
   e.renderer.renderBufferDirect===delegate&&suitable(e,actualGL)&&LANES.every(k=>matchStudy(street.study(k),seat![k]));
 }
 return Object.freeze({
  /** One synchronous cold batch, with one separate natural zero pass per lane, no stage positive. */
  cold(e:Epoch,f:Frame){
   if(state!=='idle'){f.draw();return false;}
   let c:ReturnType<WebGLRenderer['getContext']>|undefined,a:ReturnType<Street['study']>=undefined,b:ReturnType<Street['study']>=undefined,good=false;
   try{
    c=e.renderer.getContext();a=street.study('road');b=street.study('ground');
    good='drawArraysInstanced'in c&&!!a&&!!b&&suitable(e,c as WebGL2RenderingContext)&&f.holds();
   }catch{}
   if(!good||!a||!b||!c){f.draw();return false;}
   const g=c as WebGL2RenderingContext;captured=Object.freeze({...e});actualGL=g;delegate=e.renderer.renderBufferDirect;seat={road:a,ground:b};
   let stamp:ReturnType<Frame['stamp']>;
   try{stamp=[...f.stamp()];if(!stamp.length)throw Error('missing genuine frozen frame stamp');}
   catch(x){fail(fmt(x));f.draw();return false;}
   state='running';arms=[];const aggregateEpoch:AggregateEpoch={};
   try{
    for(const name of phaseNames){
     if(!ready(e)||!f.holds()||!same(stamp,f.stamp()))throw Error('original frame or owner changed during neutral batch');
     const arm=renderWitness(e,g,seat,profiles,name,f.draw,aggregateEpoch);arms.push(arm);
     if(arm.error)throw Error(name+': '+arm.error);
    }
    if(!ready(e)||!f.holds()||!same(stamp,f.stamp()))throw Error('original pose/camera continuity lost after restore');
    const [base,A,B,end]=arms;
    if(!arms.every(a=>!!a.raw&&sameRaw(a.raw,base.raw!)))throw Error('native original/independent zeros/restore RGBA differ');
    for(const k of LANES){
     const a=base.leaves[k]!,road=A.leaves[k]!,ground=B.leaves[k]!,last=end.leaves[k]!;
     if(!samePhysical(a,road)||!samePhysical(a,ground)||!samePhysical(a,last)||a.program!==last.program||a.vao!==last.vao)
      throw Error('original physical uniform/VAO/buffer sampler custody drift '+k);
     const neutral=k==='road'?road:ground;
     if(neutral.program===a.program||!neutral.alternate)throw Error('no fresh device neutral material '+k);
    }
    if(!sameTrace(base.rows,A.rows,'road')||!sameTrace(base.rows,B.rows,'ground')||!sameTrace(base.rows,end.rows,undefined))
     throw Error('original protected queue/VAO/program/command order changed');
   }catch(x){
    // Discard authority, not evidence. If the previous detected arm was not
    // a restored original, paint a stock original once for the display.
    if(!arms.length||arms.at(-1)?.name!=='restored'){
     try{arms.push(renderWitness(e,g,seat,profiles,'restored',f.draw,aggregateEpoch));}
     catch{/* retain all collected partial traces */}
    }
    fail(fmt(x));return false;
   }
   state='checking';
   task=(async()=>{
    try{
     const phases=await Promise.all(arms.map(compact));
     if(closed())return;
     // Native equality evidence only. A later ordinary pose must be checked anew.
     const out={schema:'kensington-native-zero-two-owners-camera-abi-v3',status:'evidence-only',phases,frameStamp:[...stamp],
      nativeOwnsArchivedReceipt:false,visibleCandidate:false} as const;
     result=immutable({...out,receiptSHA256:await shaText(JSON.stringify(out))});
     if(closed()){result=undefined;return;}
     state='evidence-only';return result;
    }catch(x){fail(fmt(x));return;}
   })();
   return true;
  },
  status(){return {state,hold,partial:arms.map(a=>({name:a.name,error:a.error??null,nativeCommands:a.rows.length,raw:!!a.raw})),
   witness:liveGrant?1:0,artSubmitted:false};},
  receipts(){return task;},
  raw(name:Phase){return arms.find(a=>a.name===name)?.raw?.slice();},
  /** User-independent archive hooks; no context, live handle, shader material
   * or mutable internal buffer leaves this evidence observer. */
  archive(name:Phase){
   const a=arms.find(q=>q.name===name);if(!a)return;
   return {name,error:a.error??null,rows:structuredClone(a.rows),
    owners:LANES.flatMap(k=>{
     const l=a.leaves[k];if(!l)return [];
     return [{lane:k,alternate:l.alternate,program:key(l.program),vao:key(l.vao),
      sources:{...l.source},eyeABI:l.eyeABI,matrices:structuredClone(l.matrices),uniformNumeric:structuredClone(l.scalars),
      buffers:l.binds.map(x=>({name:x.name,handle:key(x.handle),index:x.index,length:x.length,
       sha256:x.sha,raw:x.raw?.slice()})),
      textures:l.samplers.map(x=>({name:x.name,unit:x.unit,handle:key(x.handle),kind:x.kind,textureParams:[...x.config],
       ...(x.kind==='r187-inactive-aggregate'?{route:{...x.route},nativeGain:0}:
        {source:key(x.source),revision:x.revision,sourceRevision:x.sourceRevision})}))}];
    })};
  },
  /** Records one real independent decision for THIS in-context evidence only. */
  authorize(p:IndependentGo){
   if(state!=='evidence-only'||liveGrant||!result||p.receiptSHA256!==result.receiptSHA256||!p.review||!p.lanes.length||
      new Set(p.lanes).size!==p.lanes.length||p.lanes.some(k=>!LANES.includes(k)))return false;
   try{if(!independent(p,result))return false;}catch{return false;}
   liveGrant=Object.freeze({...p,lanes:Object.freeze([...p.lanes])});return true;
  },
  /** Cheap steady qualification: references, a few active state/matrix queries;
   * the production adapter alone can bring a gain to 1 at its actual leaf. */
  current(e:Epoch):Partial<Record<Lane,NativeProof>>{
   const g=actualGL,r=e.renderer,go=liveGrant;
   try{
   if(state!=='evidence-only'||!g||!go||!ready(e)||!delegate||!seat)return {};
   const result:Partial<Record<Lane,NativeProof>>={},base=arms[0];
   for(const k of go.lanes){
    const zero=arms[k==='road'?1:2].leaves[k]!,old=base.leaves[k]!,s=seat[k],original=street.study(k)!;
    const still=()=>state==='evidence-only'&&liveGrant===go&&ready(e)&&
     materialProgram(r,s.original)===old.program&&materialProgram(r,s.alternate)===zero.program&&
     currentTextureOwners(r,s.original,old.samplers)&&currentTextureOwners(r,s.alternate,zero.samplers);
    if(!still())continue;
    result[k]={renderer:r,scene:e.scene,camera:e.camera,lane:k,mesh:original.object,original:original.original,
     substitute:original.alternate,oldProgram:old.program,activeProgram:zero.program,baseDelegate:delegate,
     current:still,acceptActual(gl){try{return gl===g&&still()&&eligibleSteadyLeaf(g,r,e.camera,s,zero);}catch{return false;}}};
   }
   return result;
   }catch{return {};}
  },
  close(){if(state==='running')return;liveGrant=undefined;actualGL=undefined;captured=undefined;seat=undefined;state='closed';}
 });
}
