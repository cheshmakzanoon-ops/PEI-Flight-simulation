import {BufferAttribute,Camera,DataTexture,Material,PerspectiveCamera,Scene,ShaderMaterial,Texture,WebGLRenderer} from 'three';
import type {GroundOffer} from '../kensington/ground-owner.ts';
import {LOT_GROUND,type GroundSource} from './lot-ground.ts';
import {describeV3Receiver,type V3ReceiverEpoch,type NativeCPUWitness} from './receiver-epoch.ts';

export function requireExact(value:unknown,reason:string):asserts value{
 if(!value)throw Error(reason);
}
const fail=String;
export const words=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
export const bytes=(a:Uint8Array,b:Uint8Array)=>{
 if(a.byteLength!==b.byteLength)return false;
 for(let i=0;i<a.byteLength;i++)if(a[i]!==b[i])return false;
 return true;
};
type Numbers=readonly (number|boolean)[];
type PinnedVBO=NativeCPUWitness&Readonly<{handle:number}>;
const num=(u:unknown):Numbers=>{
 if(typeof u==='number'||typeof u==='boolean')return [u];
 if(ArrayBuffer.isView(u)&&!(u instanceof DataView))return Array.from(u as unknown as ArrayLike<number>);
 throw Error('native uniform has unsupported data');
};
const sameSource=(a:GroundSource,b:GroundSource)=>a.vertexShader===b.vertexShader&&a.fragmentShader===b.fragmentShader;
export const source=(gl:WebGL2RenderingContext,p:WebGLProgram):GroundSource=>{
 const a=gl.getAttachedShaders(p);requireExact(a?.length===2,'native program lacks original shader strings');
 const pair=a.map(s=>[gl.getShaderParameter(s,gl.SHADER_TYPE),gl.getShaderSource(s)] as const);
 const V=pair.find(x=>x[0]===gl.VERTEX_SHADER)?.[1],F=pair.find(x=>x[0]===gl.FRAGMENT_SHADER)?.[1];
 requireExact(typeof V==='string'&&typeof F==='string','native program shader stages missing');
 return {vertexShader:V,fragmentShader:F};
};
type Properties=Readonly<{currentProgram?:{program?:WebGLProgram};__webglTexture?:WebGLTexture;uniforms?:Record<string,{value:unknown}>}>;
const record=(r:WebGLRenderer,o:object)=>r.properties.get(o) as Properties;
const linkOwn=(r:WebGLRenderer,p:WebGLProgram,m:Material)=>record(r,m).currentProgram?.program===p;
const officialTexture=(r:WebGLRenderer,t:Texture)=>record(r,t).__webglTexture;
export type HandleID=(x:object|null)=>number;
export function handleIDs():HandleID{
 const w=new WeakMap<object,number>();let next=1;
 return x=>{if(!x)return 0;if(!w.has(x))w.set(x,next++);return w.get(x)!;};
}
function uniform(gl:WebGL2RenderingContext,p:WebGLProgram,n:string){
 const x=gl.getUniformLocation(p,n);requireExact(x!==null,'missing actual native uniform '+n);
 const a=num(gl.getUniform(p,x));requireExact(a.every(v=>typeof v==='boolean'||Number.isFinite(v)),'nonfinite native uniform '+n);
 return a;
}
function matrix(gl:WebGL2RenderingContext,p:WebGLProgram,n:string,a:readonly number[]){
 const q=uniform(gl,p,n);requireExact(words(q,a.map(Math.fround)),'wrong uploaded old matrix '+n);
 return q;
}
function ownerLanes(gl:WebGL2RenderingContext,p:WebGLProgram,offer:GroundOffer,ids:HandleID,
 epoch:V3ReceiverEpoch,prior?:readonly PinnedVBO[]){
 const fault=epoch.why(offer);if(fault)throw Error(fault);
 const attr=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES) as number;
 requireExact(attr===2,'unexpected original N112 active lane count');
 const ls=new Set<string>();
 for(let i=0;i<attr;i++){
  const row=gl.getActiveAttrib(p,i);requireExact(row&&row.size===1&&!ls.has(row.name),'invalid native position/uv attribute');
  requireExact(row.name==='position'&&row.type===gl.FLOAT_VEC3||row.name==='uv'&&row.type===gl.FLOAT_VEC2,'foreign N112 GL attribute');
  ls.add(row.name);
 }
 const hold=gl.getParameter(gl.COPY_READ_BUFFER_BINDING) as WebGLBuffer|null,used=new Set<WebGLBuffer>();
 try{
  return LOT_GROUND.lanes.map((q,i)=>{
   const a=q.key==='index'?offer.geometry.index:offer.geometry.getAttribute(q.key);
   const slot=epoch.slots[i];
   requireExact(a instanceof BufferAttribute&&a===slot.attribute&&a.array===slot.array&&slot.name===q.key&&
    a.array instanceof q.type&&!a.normalized&&a.count===q.count&&a.itemSize===q.size&&a.version===slot.version,'lost selected actual epoch CPU lane '+q.key);
   let h:WebGLBuffer|null,loc=-1;
   if(q.key==='index')h=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
   else {
    loc=gl.getAttribLocation(p,q.key);const attr=(k:number)=>gl.getVertexAttrib(loc,k);
    requireExact(loc===(q.key==='position'?0:2)&&attr(gl.VERTEX_ATTRIB_ARRAY_ENABLED)&&attr(gl.VERTEX_ATTRIB_ARRAY_SIZE)===q.size&&
     attr(gl.VERTEX_ATTRIB_ARRAY_TYPE)===gl.FLOAT&&attr(gl.VERTEX_ATTRIB_ARRAY_STRIDE)===q.size*4&&!attr(gl.VERTEX_ATTRIB_ARRAY_INTEGER)&&
     !attr(gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)&&attr(gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===0&&gl.getVertexAttribOffset(loc,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0,
     'current VAO typed layout differs '+q.key);
    h=attr(gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
   }
   requireExact(h&&gl.isBuffer(h)&&!used.has(h),'absent/aliased original P/UV/E buffer');used.add(h);
   gl.bindBuffer(gl.COPY_READ_BUFFER,h);
   const cpu=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength),raw=new Uint8Array(cpu.byteLength);
   requireExact(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)===cpu.byteLength,'native P/UV/E extent mismatch');
   gl.getBufferSubData(gl.COPY_READ_BUFFER,0,raw);
   requireExact(bytes(cpu,raw),'native P/UV/E bytes differ '+q.key);
   if(prior){
    const old=prior[i];requireExact(old?.name===q.key&&old.version===a.version&&old.handle===ids(h)&&bytes(old.raw,raw),'native lane drift from exact old Dispatch '+q.key);
   }
   return {name:q.key,loc,handle:ids(h),raw,version:a.version};
  });
 }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,hold);}
}
type Sampler=Readonly<{name:string;unit:number;handle:number;texture:number;wrapper:number;source:number;wire:number;
  version:number;sourceVersion:number;state:readonly number[]}>;
const samplerNames=['coverMap','detailMap','imageMap','paintMap'];
function uniforms(gl:WebGL2RenderingContext,r:WebGLRenderer,p:WebGLProgram,m:ShaderMaterial,stock:ShaderMaterial,mask:DataTexture|undefined,ids:HandleID){
 const nw=record(r,m).uniforms;
 requireExact(nw,'no existing Three uniforms at native submission');
 const current=gl.getParameter(gl.ACTIVE_TEXTURE) as number,scalars=new Map<string,Numbers>();
 const samplers:Sampler[]=[],examined=new Set<string>();let chart:Sampler|undefined;
 try{
  for(let i=0,total=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS) as number;i<total;i++){
   const u=gl.getActiveUniform(p,i);requireExact(u&&u.size>=1&&u.size<=32,'unknown ground uniform roster');
   requireExact(u.size===1||u.name.includes('[0]'),'noncanonical ground uniform array');
   for(let k=0;k<u.size;k++){
    const key=u.size===1?u.name:u.name.replace('[0]','['+k+']');
    requireExact(!examined.has(key),'duplicate native ground uniform');examined.add(key);
    const v=uniform(gl,p,key);
    if(u.type!==gl.SAMPLER_2D){
     // There are no non-2D samplers in this SHA-pinned linked profile.
     requireExact(!samplerNames.includes(key)&&key!=='kgLotMask','wrong linked sampler class');
     scalars.set(key,v);continue;
    }
    requireExact(u.size===1&&(samplerNames.includes(key)||mask&&key==='kgLotMask'),'unissued active ground sampler '+key);
    const own=nw[key],t=own?.value,numUnit=v[0];
    requireExact(t instanceof Texture&&typeof numUnit==='number'&&Number.isInteger(numUnit)&&numUnit>=0&&numUnit<gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),'placeholder sampler '+key);
    requireExact(m.uniforms[key]===own,'native sampler not linked to its current Three wrapper');
    requireExact(key==='kgLotMask'?t===mask:own===stock.uniforms[key],'wrong borrowed texture/wrapper '+key);
    gl.activeTexture(gl.TEXTURE0+numUnit);
    const h=gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture|null;
    requireExact(h&&gl.isTexture(h)&&h===officialTexture(r,t)&&gl.getParameter(gl.SAMPLER_BINDING)===null,'native sampler handle or sampler object differs '+key);
    const state=[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER,gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,
     gl.TEXTURE_BASE_LEVEL,gl.TEXTURE_MAX_LEVEL,gl.TEXTURE_COMPARE_MODE].map(n=>gl.getTexParameter(gl.TEXTURE_2D,n) as number);
    const o={name:key,unit:numUnit,handle:ids(h),texture:ids(t),wrapper:ids(own),source:ids(t.source),wire:ids(t.source.data),
     version:t.version,sourceVersion:t.source.version,state};
    if(key==='kgLotMask'){chart=o;requireExact(state[0]===gl.LINEAR&&state[1]===gl.LINEAR&&state[2]===gl.CLAMP_TO_EDGE&&
      state[3]===gl.CLAMP_TO_EDGE&&state[4]===0&&state[6]===gl.NONE,'unexpected actual chart sampling');}
    else samplers.push(o);
   }
  }
 }finally{gl.activeTexture(current);}
 samplers.sort((a,b)=>a.name.localeCompare(b.name));
 requireExact(words(samplers.map(q=>q.name),samplerNames),'incomplete original 4-sampler native roster');
 if(mask){
  requireExact(chart&&scalars.has('kgLotBox')&&scalars.has('kgLotGain')&&words(scalars.get('kgLotGain')!,[0])&&
   words(scalars.get('kgLotBox')!,LOT_GROUND.box.map(Math.fround)),'new chart uniforms are not exact zero');
  scalars.delete('kgLotGain');scalars.delete('kgLotBox');
 }else requireExact(!chart&&![...scalars.keys()].some(x=>x.startsWith('kgLot')),'authored uniforms on original receiver');
 return {stock:[...scalars.entries()].sort(([a],[b])=>a.localeCompare(b)),samplers,chart};
}
export function raster(gl:WebGL2RenderingContext,r:WebGLRenderer,c:PerspectiveCamera,s:Scene){
 const a=gl.getContextAttributes(),dims=[gl.drawingBufferWidth,gl.drawingBufferHeight,r.domElement.clientWidth,r.domElement.clientHeight];
 const f=[gl.RED_BITS,gl.GREEN_BITS,gl.BLUE_BITS,gl.ALPHA_BITS,gl.DEPTH_BITS,gl.SAMPLES].map(k=>gl.getParameter(k));
 const viewport=Array.from(gl.getParameter(gl.VIEWPORT) as Int32Array);
 requireExact(gl===r.getContext()&&!gl.isContextLost()&&a?.alpha===true&&a.depth&&a.antialias&&
  r.domElement===document.querySelector('#world')&&document.visibilityState==='visible'&&!r.xr.isPresenting&&
  !r.shadowMap.enabled&&!s.overrideMaterial&&!r.localClippingEnabled&&!r.clippingPlanes.length&&r.getRenderTarget()===null&&
  !r.getScissorTest()&&!gl.isEnabled(gl.SCISSOR_TEST)&&gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null&&
  !gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)&&gl.getParameter(gl.PACK_ALIGNMENT)===4&&
  [gl.PACK_ROW_LENGTH,gl.PACK_SKIP_PIXELS,gl.PACK_SKIP_ROWS].every(s=>gl.getParameter(s)===0)&&
  r.capabilities.logarithmicDepthBuffer&&!r.capabilities.reversedDepthBuffer&&!c.parent&&!c.reversedDepth&&
  c.view===null&&c.filmOffset===0&&c.layers.mask===1&&c.near===.08&&c.far===350000&&c.fov===53&&c.zoom===1&&c.aspect===1200/760&&
  innerWidth===1200&&innerHeight===760&&devicePixelRatio===1&&r.getPixelRatio()===1&&
  words(dims,[1200,760,1200,760])&&words(f,[8,8,8,8,24,4])&&words(viewport,[0,0,1200,760]),
  'unqualified original V3 default raster');
 return {dims,format:f,viewport};
}
function nativeDepth(gl:WebGL2RenderingContext){
 const depth = [gl.isEnabled(gl.DEPTH_TEST),gl.getParameter(gl.DEPTH_WRITEMASK),gl.getParameter(gl.DEPTH_FUNC),
  gl.isEnabled(gl.CULL_FACE),gl.getParameter(gl.CULL_FACE_MODE),gl.getParameter(gl.FRONT_FACE),gl.isEnabled(gl.BLEND),
  gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE),gl.isEnabled(gl.POLYGON_OFFSET_FILL),gl.isEnabled(gl.SCISSOR_TEST),
  gl.isEnabled(gl.STENCIL_TEST),...Array.from(gl.getParameter(gl.COLOR_WRITEMASK) as boolean[])];
 requireExact(words(depth,[true,true,gl.LEQUAL,true,gl.BACK,gl.CCW,false,false,false,false,false,true,true,true,true]),'wrong actual ground opaque depth/cull/raster state');
 return depth;
}
const renderPose=(c:PerspectiveCamera)=>[c.projectionMatrix.toArray(),c.matrixWorldInverse.toArray(),c.position.toArray()];
type Leaf=Readonly<{program:number;vao:number;mat:number;source:GroundSource;buffers:ReturnType<typeof ownerLanes>;
  cpuReceiver:ReturnType<typeof describeV3Receiver>;uniforms:ReturnType<typeof uniforms>;depth:ReturnType<typeof nativeDepth>;projection:Numbers;view:Numbers;model:Numbers;eye:Numbers}>;
type Queue=Readonly<{o:number;g:number;sorted:number;actual:number;p:number;v:number;framebuffer:number;camera:number;scene:number;group:number[];
 method:string;args:number[];selected:boolean;lot:boolean}>;
type Pass=Readonly<{label:string;capture?:Uint8Array;leaf?:Leaf;queue:Queue[];pose?:number[][];errors:string[];rendered:boolean;
  submittedZero:number;chartUpload:readonly number[][];raster?:ReturnType<typeof raster>;observedSource?:GroundSource}>;
function enroll(gl:WebGL2RenderingContext,r:WebGLRenderer,s:Scene,c:PerspectiveCamera,offer:GroundOffer,m:ShaderMaterial,
 expected:GroundSource,ids:HandleID,epoch:V3ReceiverEpoch,prior:readonly PinnedVBO[]|undefined,
 observe:(s:GroundSource)=>void,mask?:DataTexture):Leaf{
 raster(gl,r,c,s);
 const p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null,va=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
 requireExact(p&&va&&gl.isProgram(p)&&gl.isVertexArray(va)&&gl.getProgramParameter(p,gl.LINK_STATUS)&&linkOwn(r,p,m),'owned linked original/zero program missing');
 const text=source(gl,p);observe(text);requireExact(sameSource(text,expected),'linked V3 shader source differs (V9 is history, not authority)');
 const model=matrix(gl,p,'modelMatrix',offer.mesh.matrixWorld.elements);
 requireExact(words(model,LOT_GROUND.matrix.map(Math.fround)),'wrong native N112 model anchor');
 const projection=matrix(gl,p,'projectionMatrix',c.projectionMatrix.elements),view=matrix(gl,p,'viewMatrix',c.matrixWorldInverse.elements),
  eye=matrix(gl,p,'cameraPosition',c.position.toArray());
 return {program:ids(p),vao:ids(va),mat:ids(m),source:text,cpuReceiver:describeV3Receiver(offer),
  buffers:ownerLanes(gl,p,offer,ids,epoch,prior),
  uniforms:uniforms(gl,r,p,m,offer.material,mask,ids),depth:nativeDepth(gl),projection,view,model,eye};
}
type Paint=()=>boolean;
type In=Readonly<{r:WebGLRenderer;gl:WebGL2RenderingContext;s:Scene;c:PerspectiveCamera;offer:GroundOffer;
 original:GroundSource;render:Paint;ids:HandleID;holds:()=>boolean;anchor:WebGLRenderer['renderBufferDirect'];
 epoch:V3ReceiverEpoch;warmBuffers?:readonly PinnedVBO[]}>;
type Alt=Readonly<{m:ShaderMaterial;source:GroundSource;mask:DataTexture}>;
/** A synchronous, deliberately narrow native witness. It never mutates the
 * selected mesh, original material, its texture bank, queue, or scene. */
export function capture(i:In,label:string,alt?:Alt):Pass{
 const {r,gl,s,c,offer,ids}=i,errors:string[]=[],queue:Queue[]=[],chartUpload:number[][]=[];
 const restore:(()=>void)[]=[];
 let rendered=false,submittedZero=0,leaf:Leaf|undefined,capture:Uint8Array|undefined,pose:number[][]|undefined;
 let rs:ReturnType<typeof raster>|undefined,selector=0,calls=0,observedSource:GroundSource|undefined;
 type Key=Parameters<WebGLRenderer['renderBufferDirect']>;
 let slot:Readonly<{p:Key;actual:Material;marked:boolean}>|undefined;
 function wrap(target:object,key:string,mk:(f:(...a:unknown[])=>unknown)=>(...a:unknown[])=>unknown){
  const q=target as Record<string,unknown>,base=q[key];
  requireExact(typeof base==='function','no native method '+key);
  const old=Object.getOwnPropertyDescriptor(target,key),next=mk(base as (...a:unknown[])=>unknown);
  q[key]=next;requireExact(q[key]===next,'foreign method wrapper '+key);
  restore.push(()=>{if(q[key]!==next)errors.push('foreign hook drift '+key);
   if(old)Object.defineProperty(target,key,old);else delete q[key];});
 }
 let attempted=false;
 try{
  const epochFault=i.epoch.why(offer);
  if(epochFault)throw Error(epochFault);
  if(!i.holds()||r.renderBufferDirect!==i.anchor||!offer.current())throw Error('ground owner changed before '+label);
  rs=raster(gl,r,c,s);requireExact(gl.getError()===gl.NO_ERROR,'nonclean entry GL state');
  const direct:WebGLRenderer['renderBufferDirect']=function(...a:Key){
   const [cam,sc,geometry,mat,o,group]=a;
   if(slot)throw Error('nested sorted submission');
   const mine=o===offer.mesh;
   let current=mat;
   const correct=mine&&cameraFor(cam,c)&&sc===s&&geometry===offer.geometry&&mat===offer.material&&group===null&&offer.current();
   if(mine){
    calls++;
    if(!correct){errors.push('foreign selected ground sorted slot');}
    else if(alt&&!errors.length)current=alt.m;
   }
   slot={p:a,actual:current,marked:current!==mat};
   try{return Reflect.apply(i.anchor,r,[cam,sc,geometry,current,o,group]);}
   finally{slot=undefined;}
  };
  wrap(r,'renderBufferDirect',()=>direct as (...a:unknown[])=>unknown);
  if(alt){
   for(const u of ['texStorage2D','texSubImage2D','texImage2D','generateMipmap'])
    wrap(gl,u,f=>function(...args){
     const mask=alt.mask,data=mask.image.data as Uint8Array;
     if(slot?.marked&&args[0]===gl.TEXTURE_2D&&gl.getParameter(gl.TEXTURE_BINDING_2D)===officialTexture(r,mask)){
      if(u==='texStorage2D'&&words(args,[gl.TEXTURE_2D,1,gl.RGBA8,256,256]))chartUpload.push(args as number[]);
      else if(u==='texSubImage2D'&&args.length===9&&words(args.slice(0,8),[gl.TEXTURE_2D,0,0,0,256,256,gl.RGBA,gl.UNSIGNED_BYTE])&&args[8]===data)
       chartUpload.push(args.slice(0,8) as number[]);
      else errors.push('unexpected owned chart upload '+u);
     }
     return Reflect.apply(f,gl,args);
    });
  }
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
   wrap(gl,name,f=>function(...a){
    const call=slot,marked=call?.marked===true;
    let row:Queue|undefined;
    try{
     requireExact(call&&a.every(x=>typeof x==='number'&&Number.isFinite(x)),'unattributed GL draw command');
     const [cam,sc,g,m,o,group]=call.p,p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null,
       va=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
     requireExact(p&&va,'GL draw missing program/VAO');
     row={o:ids(o),g:ids(g),sorted:ids(m),actual:ids(call.actual),p:ids(p),v:ids(va),
      framebuffer:ids(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) as WebGLFramebuffer|null),
      camera:ids(cam),scene:ids(sc),group:group?[group.start,group.count,group.materialIndex??0]:[],method:name,args:a as number[],
      selected:o===offer.mesh,lot:o.name==='Kensington ordinary windows'};
     requireExact(queue.length<512,'actual V3 queue exceeded bounded trace');
     if(o===offer.mesh){
      requireExact(++selector===1&&calls===1&&name==='drawElements'&&words(a,[4,75264,5123,0])&&i.holds()&&offer.current()&&
       row.framebuffer===0&&m===offer.material,'bad actual owner command');
      if(marked)requireExact(alt&&chartUpload.length===2&&!errors.length,'no complete exact cold chart transfer');
      leaf=enroll(gl,r,s,c,offer,call.actual as ShaderMaterial,marked?alt!.source:i.original,ids,i.epoch,i.warmBuffers,
       x=>{observedSource=x;},marked?alt!.mask:undefined);
     }
     requireExact(!marked||!errors.length,'prior fault prohibited zero submit');
    }catch(e){
     errors.push(fail(e));
     if(marked)return; // including source/matrix/VAO/context/queue faults
    }
    const answer=Reflect.apply(f,gl,a);
    if(row&&queue.length<512)queue.push(row);
    if(marked)submittedZero++;
    return answer;
   });
  attempted=true;rendered=i.render();
  rs=raster(gl,r,c,s);pose=renderPose(c);
  requireExact(gl.getError()===gl.NO_ERROR,'nonclean V3 draw GL state');
  requireExact(queue.length===r.info.render.calls,'incomplete actual native V3 draw trace');
  if(label!=='dispatch-old'){
   const raw=new Uint8Array(1200*760*4);gl.readPixels(0,0,1200,760,gl.RGBA,gl.UNSIGNED_BYTE,raw);
   requireExact(gl.getError()===gl.NO_ERROR,'V3 raw RGBA readback error');capture=raw;
  }
  requireExact(calls===1&&selector===1&&!!leaf&&(alt?submittedZero===1:submittedZero===0),'one physical selected original/zero draw not witnessed');
 }catch(e){errors.push(fail(e));}
 finally{
  for(const done of restore.reverse())try{done();}catch(e){errors.push(fail(e));}
 }
 if(!attempted){try{rendered=i.render();}catch(e){errors.push(fail(e));}}
 return {label,capture,leaf,queue,pose,errors,rendered,submittedZero,chartUpload,raster:rs,observedSource};
}
function cameraFor(a:Camera,b:PerspectiveCamera){return a===b;}
export function fullOpaque(a:Uint8Array|undefined){
 if(!a||a.length!==1200*760*4)return false;
 for(let j=3;j<a.length;j+=4)if(a[j]!==255)return false;
 return true;
}
function sameJSON(a:unknown,b:unknown){return JSON.stringify(a)===JSON.stringify(b);}
export function samePaint(a:Pass,b:Pass,zero:boolean){
 if(a.errors.length||b.errors.length||!a.leaf||!b.leaf||!a.capture||!b.capture||!a.pose||!b.pose||
    !a.pose.every((v,j)=>words(v,b.pose![j]))||!fullOpaque(a.capture)||!fullOpaque(b.capture)||!bytes(a.capture,b.capture)||
    !a.rendered||!b.rendered||a.queue.length!==b.queue.length||a.queue.length<100)return false;
 const  [A,B]=[a.leaf,b.leaf];
 if(!words(A.depth,B.depth)||!words(A.projection,B.projection)||!words(A.view,B.view)||!words(A.model,B.model)||!words(A.eye,B.eye)||
    !A.buffers.every((x,i)=>x.handle===B.buffers[i]?.handle&&x.loc===B.buffers[i]?.loc&&x.version===B.buffers[i]?.version&&bytes(x.raw,B.buffers[i].raw))||
    !A.uniforms.stock.every(([n,d],i)=>n===B.uniforms.stock[i]?.[0]&&words(d,B.uniforms.stock[i][1]))||
    A.uniforms.stock.length!==B.uniforms.stock.length)return false;
 const ignoreUnit=({unit,...x}:Sampler)=>zero?x:{...x,unit};
 if(!sameJSON(A.uniforms.samplers.map(ignoreUnit),B.uniforms.samplers.map(ignoreUnit))||
    (zero?A.program===B.program||!B.uniforms.chart||b.submittedZero!==1
      :A.program!==B.program||A.vao!==B.vao||a.submittedZero!==0||b.submittedZero!==0))return false;
 const seatRow=(q:Queue)=>q.lot&&q.method==='drawArrays'&&words(q.args,[4,0,882]);
 const residual=(q:Queue)=>q.method==='drawElements'&&words(q.args,[4,28584,5123,0]);
 if(a.queue.filter(seatRow).length!==1||a.queue.filter(residual).length!==1||
    !sameJSON(a.raster,b.raster))return false;
 return a.queue.every((x,j)=>{
  const y=b.queue[j];
  if(zero&&x.selected){
   const {p:ap,v:av,actual:ax,...u}=x,{p:bp,v:bv,actual:bx,...v}=y;
   return ap===A.program&&bp===B.program&&av===A.vao&&bv===B.vao&&ax===A.mat&&bx===B.mat&&sameJSON(u,v);
  }
  return sameJSON(x,y);
 });
}
export type NativePass=Pass;
export type NativeIn=In;
