import type {WebGLRenderer, Scene, PerspectiveCamera} from 'three';
import type {prepareSeacowTill} from './seacow-clay-receiver.ts';
type Scope=NonNullable<Awaited<ReturnType<typeof prepareSeacowTill>>>;
type Pose={t:number;x:number;y:number;z:number;heading:number;speed:number;status:string};
type E={readonly GPU_DISJOINT_EXT:number;readonly TIME_ELAPSED_EXT:number};
type Queries=[WebGLQuery,WebGLQuery][];
const frames:Pose[]=[];
const batches:{gl:WebGL2RenderingContext;ext:E;queries:Queries;available: boolean;renderer:string;pose:Pose}[]=[];
const result=()=>batches.map(row=>{
 const {gl,ext,queries}=row;
 if(!row.available||gl.isContextLost()||gl.getParameter(ext.GPU_DISJOINT_EXT))return {status:'disjoint-or-unavailable',renderer:row.renderer,pose:row.pose};
 if(!queries.every(pair=>pair.every(q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))))return {status:'pending',pose:row.pose};
 const ms=queries.map(pair=>pair.map(q=>Number(gl.getQueryParameter(q,gl.QUERY_RESULT))*.000001));
 return {status:'software-queue-results',ms,pose:row.pose,renderer:row.renderer,extension:!!ext};
});
export const pairedSeacow={frames,take(r:WebGLRenderer,_s:Scene,_c:PerspectiveCamera,_q:Scope,stock:()=>void,fit:()=>void,pose:Pose){
 const gl=r.getContext() as WebGL2RenderingContext,ext=gl.getExtension('EXT_disjoint_timer_query_webgl2') as E|null;
 if(!ext||gl.getParameter(ext.GPU_DISJOINT_EXT)){fit();frames.push(pose);return;}
 const info=gl.getExtension('WEBGL_debug_renderer_info'),renderer=String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER));
 const queries:Queries=[];
 const q=(draw:()=>void)=>{
  const token=gl.createQuery();if(!token)throw Error('unavailable time query');
  gl.beginQuery(ext.TIME_ELAPSED_EXT,token);try{draw();}finally{gl.endQuery(ext.TIME_ELAPSED_EXT);}
  return token;
 };
 const current=gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY);
 if(current||gl.getError()!==0){fit();frames.push(pose);return;}
 for(let i=0;i<12;i++){
  // Reverse both phases to limit order and pacing bias. No finish or reads.
  if(i%2===0){const a=q(stock),b=q(fit);queries.push([a,b]);}
  else {const b=q(fit),a=q(stock);queries.push([a,b]);}
 }
 const available=!gl.getParameter(ext.GPU_DISJOINT_EXT)&&gl.getError()===0;
 gl.flush();fit();frames.push(pose);batches.push({gl,ext,queries,available,renderer,pose});
}};
Object.assign(window,{__scLiveQA:frames,__scGpuTimers:result});
