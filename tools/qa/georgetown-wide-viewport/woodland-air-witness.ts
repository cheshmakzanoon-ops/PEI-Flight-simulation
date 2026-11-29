import * as T from 'three';
import type {Vegetation} from './vegetation.ts';
import {borrowCanopyAir} from './woodland-air-study.ts';
import {stockRoster} from './woodland-air-keys.ts';
import {opaqueCoverageBlend} from './opaque-coverage-alpha.ts';
interface State {time:number;x:number;y:number;z:number;heading:number;status:string}
const frames:unknown[]=[];
let state:unknown={},error='',material:T.ShaderMaterial|undefined,oldMaterial:T.ShaderMaterial|undefined;
const keys=new Map(stockRoster.map(q=>[q[0]+':'+q[1],q.slice(2)])),identity=new T.Matrix4();
function expect(q:unknown,label:string):asserts q {if(!q)throw Error(label);}
const hash=(a:ArrayBuffer|Uint8Array<ArrayBuffer>|string)=>crypto.subtle.digest('SHA-256',typeof a==='string'?new TextEncoder().encode(a):a)
 .then(b=>Array.from(new Uint8Array(b),d=>d.toString(16).padStart(2,'0')).join(''));

type A=Parameters<T.WebGLRenderer['renderBufferDirect']>;type Observer=(a:A,send:(a:A)=>void)=>void;
let observer:Observer|undefined;
const exactViewer=(r:T.WebGLRenderer)=>{
 const gl=r.getContext();return [innerWidth,innerHeight,window.devicePixelRatio,r.getPixelRatio(),gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getParameter(gl.SAMPLES)];
};
const admittedViewer=[1280,720,1,1,1280,720,4].join(',');
export function installForestObserver(r:T.WebGLRenderer){
 Object.assign(window,{__georgetownCurrentViewer:()=>exactViewer(r)});
 const native=r.renderBufferDirect,send=(args:A)=>native.apply(r,args);
 r.renderBufferDirect=(...a)=>{if(observer)observer(a,send);else send(a);};
}
import type{GeorgetownWoodlandAir}from './georgetown-woodland-air/controller.ts';
export const foliageStudy={take(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,vegetation:Vegetation,route:string,mode:string,view:number,f:State,ctrl:GeorgetownWoodlandAir,draw:()=>void){
 if(route!=='georgetown-low')return false;
 const owners=vegetation.stockBordenCanopyOwners(),target=owners?.crown,roster=vegetation.ordinarySceneryCrownRoster();
 state={route,mode,view,t:f.time,exists:!!target,controller:ctrl.state,error,frames:frames.length};
 if(!target||!owners||error||frames.length>=2||mode!=='flight'||view!==0||f.status!=='flying')return false;
 const at=[14,18][frames.length];if(f.time<at)return false;
 let rendered=false;
 try{
 expect(f.time<=at+.14,'missed original time');const g=target.geometry,m=target.material,stem=g.getAttribute('stem'),shape=g.getAttribute('shape'),gl=r.getContext() as WebGL2RenderingContext;expect(typeof gl.drawElementsInstanced==='function','requires WebGL2');
 expect(r.getRenderTarget()===null&&!r.xr.isPresenting&&!gl.isContextLost()&&gl.getParameter(gl.SAMPLES)===4&&r.domElement.width===1280&&r.domElement.height===720,'foreign native target');
 expect(g.isInstancedBufferGeometry&&target.matrixWorld.equals(identity)&&target.visible&&target.name==='Mixed woodland canopies'&&!!g.index&&
 g.index.count===6&&Array.from(g.index.array).join(',')==='0,2,1,2,3,1'&&g.getAttribute('position').count===4&&!g.groups.length&&
 g.drawRange.start===0&&g.drawRange.count===Infinity&&g.instanceCount===roster.total&&roster.original>0&&roster.original<=roster.total&&
 g===owners.shadow.geometry&&roster.stems===stem.array&&roster.shapes===shape.array&&owners.shadow===roster.stock&&
 Object.entries(opaqueCoverageBlend).every(([k,v])=>m[k as keyof typeof opaqueCoverageBlend]===v)&&m.visible&&
 m.colorWrite&&m.vertexColors===false&&!m.polygonOffset&&m.onBeforeRender===T.Material.prototype.onBeforeRender,'foreign original owner');
 const atlas=m.uniforms.canopy.value as T.Texture,img=atlas.image as HTMLImageElement,source=atlas.source,texVersion=atlas.version,srcVersion=source.version;
 expect(img?.complete===true&&img?.naturalWidth>0&&new URL(img.currentSrc).pathname.endsWith('/art/canopy.webp'),'incomplete or foreign atlas');
 if(m!==oldMaterial){material?.dispose();material=borrowCanopyAir(m);oldMaterial=m;}
 expect(material,'unadmitted stock leaf program');const fork=material;
 const lease=(ctrl as unknown as {lease?:{receiver:T.Object3D;chosenMaterial:T.ShaderMaterial}}).lease;
 expect(lease?.receiver===target&&lease?.chosenMaterial!==m&&ctrl.state.phase==='ready'&&ctrl.state.admitted&&ctrl.state.draws>0,'not admitted after true Begin');
 const live=lease!.chosenMaterial;expect(live.uniforms.canopy===m.uniforms.canopy&&live.uniforms.canopySun===m.uniforms.canopySun,'production borrowed sources');
 const seen=new Set<string>(),rows:number[][]=[];let otherNear=0,otherFar=0;
 for(let i=0;i<roster.total;i++){
  const x=stem.getX(i),z=stem.getZ(i),inBox=x>=50112&&z>=34368&&x<=50688&&z<=34944;
  if(i>=roster.original)continue;
  if(!inBox){const d=Math.hypot(x-c.position.x,z-c.position.z);if(d<260)otherNear++;if(d>650)otherFar++;continue;}
  const k=x+':'+z,orig=keys.get(k);
  const y=stem.getY(i),h=shape.getX(i),w=shape.getY(i),family=shape.getZ(i),tone=shape.getW(i);
  expect(orig&&!seen.has(k)&&orig[0]===family&&orig[1]===tone&&[x,y,z,h,w].every(Number.isFinite)&&h>0&&w>0,'unregistered live tree');
  seen.add(k);rows.push([i,x,y,z,h,w,family,tone]);
 }
 expect(rows.length>=600&&otherNear>0&&otherFar>0,'stock sector missing');
 const viewer=exactViewer(r);expect(viewer.join(',')===admittedViewer,'actual CSS/device/renderer tuple');
 const P=c.projectionMatrix.elements.slice(),V=c.matrixWorldInverse.elements.slice(),baseTransform=target.matrixWorld.elements.slice(),src=g.index;
 const tuple={position:Array.from(g.getAttribute('position').array),uv:Array.from(g.getAttribute('uv').array),index:Array.from(src.array)};
 const sun=(m.uniforms.canopySun.value as T.Vector3).toArray();const queued=r.renderBufferDirect;
 const snap={revision:roster.revision,original:roster.original,total:roster.total,otherNear,otherFar,
 mesh:target.id,geometry:g.id,shadow:owners.shadow.id,atlasWidth:img.naturalWidth,atlasHeight:img.naturalHeight};
 const bytes=new Float32Array(rows.flat()).buffer;
 const seal=Promise.all([hash(m.vertexShader),hash(m.fragmentShader),hash(fork.vertexShader),hash(fork.fragmentShader),hash(bytes),hash(JSON.stringify(tuple)),hash(live.vertexShader),hash(live.fragmentShader)]);

 const programs:Record<string,{stock:number;live:number;marker:number;shadow:number;seen:number[];vaos:number[]}>={};
 const ids=new WeakMap<object,number>();let nids=0;
 const id=(obj:object|null|undefined)=>{expect(!!obj,'unbound WebGL object');let v=ids.get(obj!);if(!v){v=++nids;ids.set(obj!,v);}return v;};
 const prog=(mat:T.Material)=>(r.properties.get(mat) as unknown as {currentProgram?:{program:WebGLProgram}}).currentProgram?.program;
 const inputMatrix=target.matrixWorld.elements.slice(),stampBefore={...ctrl.state};
 function shot(name:string,gain:number,role:number,sign:number,kind:'old'|'live'|'marker'){
  expect(exactViewer(r).join(',')===admittedViewer,'changed actual viewport between arms');
  const queue:string[]=[];let hits=0,shadows=0,noNative=0;
  const seenProgram:number[]=[],vaos:number[]=[];
  fork.uniforms.forestStop.value=roster.original;fork.uniforms.forestGain.value=gain;fork.uniforms.forestPalette.value=role;fork.uniforms.forestSign.value=sign;fork.uniformsNeedUpdate=true;
  expect(!observer&&r.renderBufferDirect===queued,'changed upstream callback');
  const push=(args:A,send:(a:A)=>void)=>{
   const [qc,qs,geo,mat,obj,group]=args;expect(qc===c&&qs===s&&!r.getRenderTarget(),'nested or alternate source');
   queue.push([obj.id,geo.id,obj===target?m.uuid:mat.uuid,group?.materialIndex??-1].join(':'));
   if(obj!==target&&obj!==owners!.shadow){send(args);return;}
   const isTarget=obj===target;
   if(isTarget){expect(geo===g&&mat===(kind==='live'?live:m)&&group===null&&g.index===src&&g.getAttribute('stem')===stem&&g.getAttribute('shape')===shape,'wrong received product/stock canopy owner');
    hits++;if(kind==='marker')args[3]=fork;
   }else{expect(geo===g&&mat===owners!.shadow.material,'wrong shadow owner');shadows++;}
   const receipt:{p:WebGLProgram|null;v:WebGLVertexArrayObject|null}[]=[];
   const nativeInst=gl.drawElementsInstanced;
   gl.drawElementsInstanced=function(mode,count,type,offset,inst){expect(mode===gl.TRIANGLES&&count===6&&offset===0&&inst===g.instanceCount,'unexpected native index/instances');receipt.push({p:gl.getParameter(gl.CURRENT_PROGRAM),v:gl.getParameter(gl.VERTEX_ARRAY_BINDING)});nativeInst.call(gl,mode,count,type,offset,inst);};
   try{send(args);}finally{gl.drawElementsInstanced=nativeInst;}
   if(receipt.length!==1)noNative++;
   else{expect(receipt[0].p===prog(args[3]),'program bound at actual GL != accepted material');seenProgram[isTarget?0:1]=id(receipt[0].p);vaos[isTarget?0:1]=id(receipt[0].v);}
  };
  observer=push;const before=ctrl.state.draws;
  try{if(kind==='live')ctrl.render(draw);else draw();}finally{observer=undefined;}
  expect(ctrl.state.draws===before+(kind==='live'?1:0)&&ctrl.state.admitted&&r.renderBufferDirect===queued,'flight admission not preserved');
  expect(hits===1&&shadows===1&&!noNative&&gl.getError()===gl.NO_ERROR&&atlas.version===texVersion&&source.version===srcVersion&&
   c.projectionMatrix.elements.every((v,i)=>v===P[i])&&c.matrixWorldInverse.elements.every((v,i)=>v===V[i])&&
   target!.matrixWorld.elements.every((v,i)=>v===inputMatrix[i]),'native source/draw mutation');
  const maybe=(x:T.Material)=>prog(x)?id(prog(x)):-1;
  programs[name]={stock:maybe(m),live:maybe(live),marker:maybe(fork),shadow:maybe(owners!.shadow.material),seen:seenProgram,vaos};
  return{png:r.domElement.toDataURL(),queue,calls:r.info.render.calls,tris:r.info.render.triangles};
 }
 const old=shot('old',0,0,0,'old');rendered=true;
 const off=shot('off',0,0,0,'marker'),next=shot('next',1,0,0,'live'),oldA=shot('oldA',0,1,1,'marker'),oldB=shot('oldB',0,1,0,'marker'),nextA=shot('nextA',1,1,1,'marker'),nextB=shot('nextB',1,1,0,'marker'),
       nearA=shot('nearA',0,2,1,'marker'),nearB=shot('nearB',0,2,0,'marker'),farA=shot('farA',0,3,1,'marker'),farB=shot('farB',0,3,0,'marker'),
       again=shot('again',1,0,0,'live'),restored=shot('restored',0,0,0,'old');
 expect(programs.old.seen[0]!==programs.next.seen[0]&&programs.next.seen[0]===programs.again.seen[0]&&programs.next.seen[0]===programs.next.live&&programs.old.seen[0]===programs.old.stock,'no genuine different live program');
 expect(Object.values(programs).every(v=>v.vaos[1]===programs.old.vaos[1]&&v.seen[1]===programs.old.shadow),'changed shadow program or VAO');
 frames.push({requestedExactViewer:viewer,programs,productBefore:stampBefore,productAfter:{...ctrl.state},exactPose:{...f},V,P,camera:c.position.toArray(),matrixWorld:baseTransform,tuple,sun,rows,snap,seal,old,off,next,oldA,oldB,nextA,nextB,nearA,nearB,farA,farB,again,restored});
 return true;
 }catch(e){error=String(e);state={route,mode,view,t:f.time,frames:frames.length,error};return rendered;}
}};Object.assign(window,{__geoBeltState:()=>state,__geoBeltFrames:frames});
