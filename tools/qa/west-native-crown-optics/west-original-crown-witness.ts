/** Detached QA only. Observe real native ordinary old crowns; never replace a draw. */
import * as T from 'three';
import type {Vegetation} from './vegetation.ts';
import {STOCK_LEAF_CROWN_PROGRAM} from './stock-crown-program.ts';
import {opaqueCoverageBlend} from './opaque-coverage-alpha.ts';
import {BOUNDS,ROOTS} from './west-original-crown-roots.ts';
export const checkedOldFrames:Record<string,unknown>={};
const frames=checkedOldFrames;
export const checkedOldErrors:string[]=[];
export const oldNativeIdentity=new Map<string,{p:WebGLProgram;vao:WebGLVertexArrayObject;lanes:WebGLBuffer[]}>();
const errors=checkedOldErrors;
let trustedBegin=false;
window.addEventListener('click',e=>{if(e.isTrusted&&e.target instanceof Element&&e.target.closest('button#start'))trustedBegin=true;},{capture:true});
Object.assign(window,{__westOriginalCrown:{frames,errors}});
const words=(v:Float32Array)=>new Uint32Array(v.buffer,v.byteOffset,v.length);
const coord=(x:number,z:number)=>[...words(new Float32Array([x,z]))].join(':');
const positions=new Map<string,typeof ROOTS[number]>(ROOTS.map(r=>[coord(r.words[0],r.words[2]),r]));
const digest=async(a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
const identity=new T.Matrix4();
interface ActiveFlight {x:number;y:number;z:number;time:number;heading:number;status:string}
function need(q:unknown,m:string):asserts q{if(!q)throw Error(m);}
export function watchWestStock(
 draw:()=>void,r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,v:Vegetation,
 place:{x:number;z:number},f:ActiveFlight,
){
 if(errors.length)return draw();
 let cut:number|undefined;const d=Math.hypot(f.x-place.x,f.z-place.z);
 for(const k of [300,650])if(!Object.hasOwn(frames,k)&&d>=k){cut=k;break;}
 if(!cut)return draw();
 if(!(d<cut+8&&trustedBegin&&f.status==='flying')){
   errors.push('ordinary Western route did not meet the untouched checkpoint');return draw();
 }
 const owner=v.stockBordenCanopyOwners(),probe=r.getContext();
 if(!owner||!(probe instanceof WebGL2RenderingContext)||probe.isContextLost()||
   r.getRenderTarget()!==null||probe.getParameter(probe.SAMPLES)!==4||probe.drawingBufferWidth!==1080||probe.drawingBufferHeight!==700||
   r.getPixelRatio()!==1||r.xr.isPresenting||s.overrideMaterial){
   errors.push('unproven original owner context');return draw();
 }
 const gl:WebGL2RenderingContext=probe;
 const {crown}=owner,g=crown.geometry,m=crown.material,rr=v.ordinarySceneryCrownRoster();
 const data={
  position:g.getAttribute('position'),uv:g.getAttribute('uv'),
  stem:g.getAttribute('stem'),shape:g.getAttribute('shape'),
 };
 let nativePromise:Promise<unknown>|undefined,ownerInvocations=0,realDraws=0,here=false;
 const sorted:unknown[]=[];
 const rd=r.renderBufferDirect,old=gl.drawElementsInstanced,desc=Object.getOwnPropertyDescriptor(gl,'drawElementsInstanced');
 function observe(arg:number[]){
  need(arg.join() === [gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0,rr.total].join(),'unexpected original native instance primitive');
  const p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null;
  const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
  need(p&&vao&&gl.isProgram(p)&&gl.isVertexArray(vao)&&gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES)===4&&
    gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null,'wrong receiver native program/VAO');
  const sig=(t:GLenum,source:ArrayBufferView,length:number,name:string)=>{
   need(length<=source.byteLength&&gl.getBufferParameter(t,gl.BUFFER_SIZE)===source.byteLength,'wrong native buffer capacity '+name);
   const native=new Uint8Array(length);gl.getBufferSubData(t,0,native);
   const stock=new Uint8Array(source.buffer,source.byteOffset,length);
   need(native.every((b,i)=>b===stock[i]),'actual native geometry bytes mismatch '+name);
   return {name,length,capacity:source.byteLength,sha:digest(native)};
  };
  need(g.index&&g.index.array instanceof Uint16Array&&gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING),'wrong original index');
  const hashes=[sig(gl.ELEMENT_ARRAY_BUFFER,g.index.array,12,'index')];
  const handles:WebGLBuffer[]=[gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)];
  const previous=gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
  try{
   for(const [name,a] of Object.entries(data)){
    const k=gl.getAttribLocation(p,name),div=name==='stem'||name==='shape'?1:0;
    need(k>=0&&a.array instanceof Float32Array&&!a.normalized&&gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_ENABLED)&&
      gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_SIZE)===a.itemSize&&gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_TYPE)===gl.FLOAT&&
      gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===div&&gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===a.itemSize*4&&
      gl.getVertexAttribOffset(k,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0,'wrong native live language lane '+name);
    const buf=gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
    need(buf&&gl.isBuffer(buf),'no real native lane '+name);
    handles.push(buf);gl.bindBuffer(gl.ARRAY_BUFFER,buf);hashes.push(sig(gl.ARRAY_BUFFER,a.array,(div?rr.total:a.count)*a.itemSize*4,name));
   }
  }finally{gl.bindBuffer(gl.ARRAY_BUFFER,previous);}
  need(gl.getError()===gl.NO_ERROR,'ordinary crown readback failed');
  const registered:Record<string,unknown>[]=[],inside:number[][]=[];
  const [l,t,ri,b]=BOUNDS;
  for(let i=0;i<rr.original;i++){
   const p=i*3,q=i*4,x=rr.stems[p],z=rr.stems[p+2],w=[x,rr.stems[p+1],z,...rr.shapes.slice(q,q+4)];
   if(x>=l&&z>=t&&x<=ri&&z<=b){inside.push(w);const owner=positions.get(coord(x,z));if(owner)
    registered.push({i,key:owner.key,row:w,exact:owner.words.every((a,j)=>Object.is(a,w[j])),delta:w.map((a,j)=>a-owner.words[j])});}
  }
  oldNativeIdentity.set(String(cut),{p,vao,lanes:handles});
  return Promise.all(hashes.map(async h=>({...h,sha:await h.sha}))).then(lanes=>({args:arg,lanes,registered,inside,original:rr.original,total:rr.total,revision:rr.revision}));
 }
 try{
  need(r.getContext()===gl&&m.vertexShader===STOCK_LEAF_CROWN_PROGRAM.vertexShader&&m.fragmentShader===STOCK_LEAF_CROWN_PROGRAM.fragmentShader&&
    m.alphaToCoverage&&!m.transparent&&m.depthWrite&&m.depthTest&&m.side===T.DoubleSide&&
    Object.entries(opaqueCoverageBlend).every(([k,y])=>m[k as keyof typeof opaqueCoverageBlend]===y)&&
    data.stem.array===rr.stems&&data.shape.array===rr.shapes&&rr.original>0&&g.instanceCount===rr.total&&rr.stock===owner.shadow&&
    g.index?.count===6&&!g.groups.length&&crown.visible&&crown.matrixWorld.equals(identity),'not the exact ordinary atlas leaf owner');
 }catch(e){errors.push(String(e));return draw();}
 gl.drawElementsInstanced=function(...arg){
  if(here){realDraws++;try{nativePromise=observe(arg);}catch(e){errors.push(String(e));}}
  return Reflect.apply(old,gl,arg); // one ordinary draw, even when an observation fails
 };
 r.renderBufferDirect=function(...a){
  sorted.push([a[4].id,a[2].id,a[3].uuid,a[5]?.materialIndex??-1]);
  if(a[4]!==crown)return Reflect.apply(rd,r,a);
  ownerInvocations++;
  if(a[0]!==c||a[1]!==s||a[2]!==g||a[3]!==m||a[5]!==null){
   errors.push('native sorted seat changed');return Reflect.apply(rd,r,a);
  }
  here=true;try{return Reflect.apply(rd,r,a);}finally{here=false;}
 };
 try{draw();}
 finally{
  r.renderBufferDirect=rd;
  if(desc)Object.defineProperty(gl,'drawElementsInstanced',desc);else Reflect.deleteProperty(gl,'drawElementsInstanced');
 }
 if(ownerInvocations!==1||realDraws!==1||!nativePromise||errors.length){
  if(!errors.length)errors.push('one exact stock crown draw not observed');return;
 }
 const buf=new Uint8Array(1080*700*4);
 gl.readPixels(0,0,1080,700,gl.RGBA,gl.UNSIGNED_BYTE,buf);
 if(gl.getError()!==gl.NO_ERROR){errors.push('full original frame readback failed');return;}
 const info={d,f:{x:f.x,y:f.y,z:f.z,time:f.time,heading:f.heading},eye:c.position.toArray(),
  view:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice(),stats:[r.info.render.calls,r.info.render.triangles],
  sorted:JSON.stringify(sorted),png:r.domElement.toDataURL('image/png'),rawHash:digest(buf),owner:nativePromise};
 frames[String(cut)]=info;
}
