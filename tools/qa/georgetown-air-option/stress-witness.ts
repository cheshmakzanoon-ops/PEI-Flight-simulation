import * as T from 'three';
import type {Vegetation} from './vegetation.ts';
import type {GeorgetownWoodlandAir} from './georgetown-woodland-air/controller.ts';
type A=Parameters<T.WebGLRenderer['renderBufferDirect']>;type Watch=(a:A,pass:(a:A)=>void)=>void;
let active:Watch|undefined;
export function installForestStress(r:T.WebGLRenderer){const native=r.renderBufferDirect,pass=(a:A)=>native.apply(r,a);r.renderBufferDirect=(...a)=>{if(active)active(a,pass);else pass(a);};}
type Op='timing'|'beyond'|'stale'|'context';
let request:Op|undefined,serial=0,last:unknown=null,asyncOut:unknown=null,events:unknown[]=[];
Object.assign(window,{__forestStress:(k:Op)=>{if(request)throw Error('stress occupied');request=k;return ++serial;},__forestStressResult:()=>({serial,last,asyncOut,events})});
function ok(v:unknown,why:string):asserts v{if(!v)throw Error(why);}
export function forestStress(r:T.WebGLRenderer,scene:T.Scene,c:T.PerspectiveCamera,v:Vegetation,route:string,mode:string,view:number,f:{time:number;x:number;y:number;z:number},ctrl:GeorgetownWoodlandAir,draw:()=>void){
 if(!request||route!=='georgetown-low'||mode!=='flight'||view!==0)return false;
 const cmd=request;request=undefined;const seq=serial;
 try{
 const b=v.stockBordenCanopyOwners(),ll=(ctrl as unknown as {lease?:{chosenMaterial:T.ShaderMaterial;receiver:T.Object3D}}).lease;
 ok(b&&ll&&ll.receiver===b.crown&&ctrl.state.admitted&&ctrl.state.draws>=2,'no actual opt-in flight');const o=b.crown,stock=o.material,lit=ll.chosenMaterial,gl=r.getContext() as WebGL2RenderingContext,g=o.geometry;
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2') as {TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number}|null;
 const stat=()=>({programs:r.info.programs?.length,geometries:r.info.memory.geometries,textures:r.info.memory.textures,index:g.index?.version,stem:(g.getAttribute('stem') as T.BufferAttribute).version,shape:(g.getAttribute('shape') as T.BufferAttribute).version,texture:stock.uniforms.canopy.value.version,source:stock.uniforms.canopy.value.source.version});
 const initial={time:f.time,aircraft:[f.x,f.y,f.z],camera:c.position.toArray(),mode,view,draws:ctrl.state.draws,stats:stat(),revision:v.ordinarySceneryCrownRoster().revision};
 const prog=(m:T.Material)=>(r.properties.get(m) as unknown as {currentProgram?:{program:WebGLProgram}}).currentProgram?.program;
 const queries:{q:WebGLQuery;kind:string;i:number}[]=[];
 const shoot=(kind:'original'|'actual',which:'old'|'live',timed=false,capture=false)=>{
  let owner=0,shadow=0,submitted=0;
  const queue:string[]=[];const snapshot={...ctrl.state};
  active=(args,pass)=>{const [cam,s,geo,m,obj,group]=args;ok(cam===c&&s===scene&&!r.getRenderTarget(),'foreign framebuffer');
   queue.push([obj.id,geo.id,obj===o?stock.uuid:m.uuid,group?.materialIndex??-1].join(':'));
   if(obj!==o){if(obj===b.shadow){ok(geo===g&&m===b.shadow.material,'shadow mutated');shadow++;}return pass(args);}
   owner++;ok(geo===g&&group===null&&m===(which==='old'?stock:lit),'wrong actual crown material');
   const call=gl.drawElementsInstanced,query=timed&&ext?gl.createQuery():null;
   gl.drawElementsInstanced=function(mode,count,type,offset,N){
    const p=prog(m);ok(p&&gl.getParameter(gl.CURRENT_PROGRAM)===p&&gl.getParameter(gl.VERTEX_ARRAY_BINDING)&&mode===gl.TRIANGLES&&count===6&&N===g.instanceCount,'unlinked native program or VAO');
    if(query&&ext)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    try{call.call(gl,mode,count,type,offset,N);}finally{if(query&&ext)gl.endQuery(ext.TIME_ELAPSED_EXT);}submitted++;
   };
   try{pass(args);}finally{gl.drawElementsInstanced=call;}
   if(query)queries.push({q:query,kind,i:queries.length});};
  try{if(kind==='actual')ctrl.render(draw);else draw();}finally{active=undefined;}
  ok(owner===1&&shadow===1&&submitted===1&&gl.getError()===gl.NO_ERROR,'missing submission');
  return {calls:r.info.render.calls,triangles:r.info.render.triangles,queue:queue.join('|'),before:snapshot,after:{...ctrl.state},png:capture?r.domElement.toDataURL():undefined};
 };
 if(cmd==='timing'){
  const timingStart=stat(),base=shoot('original','old'),program=shoot('actual','live');
  ok(base.queue===program.queue,'start queue');const a=[];
  for(let j=0;j<8;j++)for(const k of(j%2?['actual','original']:['original','actual'])as('original'|'actual')[]){
   const v=shoot(k,k==='actual'?'live':'old',true);ok(v.queue===base.queue&&v.triangles===base.triangles&&v.calls===base.calls,'timed queue');
   a.push({k,calls:v.calls,triangles:v.triangles,draws:v.after.draws,scans:v.after.scans});}
  const end=stat();ok(JSON.stringify(timingStart)===JSON.stringify(end)&&ctrl.state.scans===base.before.scans,'per-pair pipeline or upload changes');
  last={seq,cmd,initial,old:base.calls,queries:queries.length,extension:!!ext,cases:a,end,timingStart};
  if(ext){const now=performance.now(),poll=()=>{try{if(queries.some(v=>!gl.getQueryParameter(v.q,gl.QUERY_RESULT_AVAILABLE))){ok(performance.now()-now<45000,'GPU query completion');setTimeout(poll,100);return;}
    const gpuDisjoint=!!gl.getParameter(ext.GPU_DISJOINT_EXT);
    const timings=queries.map(v=>({k:v.kind,ns:Number(gl.getQueryParameter(v.q,gl.QUERY_RESULT))}));queries.forEach(v=>gl.deleteQuery(v.q));asyncOut={seq,gpuDisjoint,timings};
   }catch(e){asyncOut={seq,error:String(e)};}};setTimeout(poll,70);}else asyncOut={seq,unavailable:true};
  return true;
 }
 if(cmd==='beyond'){
  const xyz=c.position.clone(),four=c.matrixWorld.elements.slice();const settings={time:f.time,pilot:[f.x,f.y,f.z]};try{
   // Deliberately move only the disposable QA camera, not the aircraft, original forest or physics.
   c.position.set(50112-2049,xyz.y,34656);c.updateMatrixWorld(true);
   const a=shoot('original','old',false,true),z=shoot('actual','old',false,true);
   ok(a.png===z.png&&a.queue===z.queue&&a.triangles===z.triangles&&a.calls===z.calls&&z.before.draws===z.after.draws&&z.after.admitted,'2049m exit did not return clean stock');
   last={seq,cmd,initial,controlledEye:c.position.toArray(),range:2049,stock:a.png,selected:z.png,domInFlight:mode==='flight',calls:z.calls,triangles:z.triangles,draws:z.after.draws};
  }finally{c.position.copy(xyz);c.updateMatrixWorld(true);}
  ok(c.matrixWorld.elements.every((x,i)=>x===four[i])&&settings.time===f.time&&settings.pilot.every((x,i)=>x===[f.x,f.y,f.z][i]),'camera return');
  const back=shoot('actual','live');ok(back.after.draws===back.before.draws+1,'original camera lost approved epoch');return true;
 }
 if(cmd==='stale'){
  const a=shoot('original','old',false,true),at=g.getAttribute('shape') as T.InstancedBufferAttribute,data=at.array,oldVersion=at.version,rev=v.ordinarySceneryCrownRoster().revision;
  // No new producer revision and no input mutation: only mark the original array dirty in this disposable game.
  at.needsUpdate=true;ok(at.array===data&&at.version===oldVersion+1&&v.ordinarySceneryCrownRoster().revision===rev,'invalid synthetic fault');
  const z=shoot('actual','old',false,true);ok(!z.after.admitted&&z.after.draws===0&&a.png===z.png&&a.queue===z.queue&&a.calls===z.calls&&a.triangles===z.triangles,'stale revision not kept stock');
  last={seq,cmd,initial,revision:rev,oldVersion,newVersion:at.version,stock:a.png,selected:z.png,state:z.after,calls:z.calls,triangles:z.triangles};return true;
 }
 if(cmd==='context'){
  const loss=gl.getExtension('WEBGL_lose_context');ok(loss,'no context-loss fixture');const witness=shoot('actual','live');last={seq,cmd,initial,before:witness.after};
  r.domElement.addEventListener('webglcontextlost',()=>queueMicrotask(()=>{events.push({kind:'lost',seq,isLost:gl.isContextLost(),state:{...ctrl.state}});setTimeout(()=>loss.restoreContext(),300);}),{once:true});
  r.domElement.addEventListener('webglcontextrestored',()=>setTimeout(()=>{events.push({kind:'restored',seq,isLost:gl.isContextLost(),state:{...ctrl.state}});},500),{once:true});
  setTimeout(()=>loss.loseContext(),30);return true;
 }
 }catch(e){last={seq,cmd,error:String(e)};}
 return false;
}
