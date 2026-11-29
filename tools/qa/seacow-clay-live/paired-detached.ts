import type {WebGLRenderer, Scene, PerspectiveCamera, ShaderMaterial} from 'three';
import type {prepareSeacowTill} from './seacow-clay-receiver.ts';
import {scopedMaterialDraw} from './material-draw-scope.ts';
type Scope=NonNullable<Awaited<ReturnType<typeof prepareSeacowTill>>>;
type Queued={id:number;object:{uuid:string};geometry:{id:number};material:{id:number};group:unknown};
type Pose={t:number;x:number;y:number;z:number;heading:number;speed:number;status:string};
const frames:unknown[]=[];
export const pairedSeacow={frames,take(r:WebGLRenderer,s:Scene,c:PerspectiveCamera,q:Scope,stock:()=>void,fit:()=>void,pose:Pose){
 const gl=r.getContext(),raw=r.renderBufferDirect;
 const rgba=()=>r.domElement.toDataURL();
 const qA=r.renderLists.get(s,0) as unknown as {opaque:Queued[];transparent:Queued[];transmissive:Queued[]};
 const queue=()=>JSON.stringify([qA.opaque,qA.transmissive,qA.transparent].map(a=>a.map(e=>[e.object.uuid,e.geometry.id,e.material.id,e.group])));
 const read=(draw:()=>void)=>{
  draw();return {png:rgba(),queue:queue(),calls:r.info.render.calls,triangles:r.info.render.triangles,restore:r.renderBufferDirect===raw};
 };
 const safe=(m:ShaderMaterial)=>()=>scopedMaterialDraw(r,stock,q.mesh,m,args=>args[2]===q.base&&args[3]===q.stock&&args[5]==null&&q.remainsStock(),
  ()=>true,args=>args[0]===c&&args[1]===s&&r.getRenderTarget()===null);
 const original=read(stock),sample=read(fit),A=read(safe(q.materials[1])),B=read(safe(q.materials[2])),restore=read(stock);
 // Test after real captured frames; deliberately do not gl.finish/take PNG in timed draws.
 const pair:[number,number][]=[];
 const time=(draw:()=>void)=>{const t=performance.now();draw();return performance.now()-t;};
 for(let i=0;i<12;i++){let a:number,b:number;if(i&1){a=time(stock);b=time(fit);}else{b=time(fit);a=time(stock);} pair.push([a,b]);}
 fit();
 frames.push({pose,eye:c.position.toArray(),view:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice(),
  model:q.mesh.matrixWorld.elements.slice(),original,sample,A,B,restore,pair,samples:gl.getParameter(gl.SAMPLES),
  timerAvailable:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),error:gl.getError()});
}};
Object.assign(window,{__scLiveQA:frames});
