/** Disposable read-only witness. The original draw, camera, material and geometry are not replaced. */
import * as T from 'three';
import {project} from '../sim/geo.ts';
import type {Flight} from '../sim/flight.ts';
const start=project(-63.7813,46.3849),windows=[[8,165],[290,465]] as const;
const bytes64=(b:Uint8Array)=>{let x='';for(let i=0;i<b.length;i+=16384)x+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(x);};
const check=(ok:unknown,t:string)=>{if(!ok)throw Error(t);};
export function qaHolmanOwners(r:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,
  state:()=>{site:string;mode:string;flight:Flight;view:number},owners:()=>{road:T.Mesh|undefined;parking:T.Mesh|undefined}){
 const gl=r.getContext() as WebGL2RenderingContext;
 let n=0,refusal='',queued:unknown,last:unknown;
 const status=()=>({n,refusal,last,queued:!!queued});
 Reflect.set(window,'__holmanRecorder',{status,take:()=>{const q=queued;queued=undefined;return q;}});
 function capture(which:'road'|'parking',o:T.Mesh,first:number,count:number,mode:number){
  const pg=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
  check(gl.isProgram(pg)&&gl.getProgramParameter(pg,gl.LINK_STATUS)===true,'unlinked old owner');
  check(gl.getParameter(gl.SAMPLES)===4&&gl.getParameter(gl.DEPTH_BITS)===24&&gl.getParameter(gl.ALPHA_BITS)===8&&
    gl.getParameter(gl.DEPTH_WRITEMASK)&&gl.isEnabled(gl.DEPTH_TEST)&&mode===gl.TRIANGLES,'stock raster changed');
  const at=(name:string)=>{
   const loc=gl.getAttribLocation(pg,name);
   if(loc<0)return;
   const attr=o.geometry.getAttribute(name);
   check(attr instanceof T.BufferAttribute&&!('isInterleavedBufferAttribute'in attr),'not an original contiguous attribute: '+name);
   const buf=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer;
   check(gl.isBuffer(buf)&&gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_ENABLED)===true&&
      gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_SIZE)===attr.itemSize&&gl.getVertexAttribOffset(loc,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0,'native pointer differs: '+name);
   const type=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_TYPE),stride=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_STRIDE);
   check(type===gl.FLOAT&&attr.array instanceof Float32Array&&!attr.normalized&&
     (stride===0||stride===attr.itemSize*4)&&gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===0,'unsupported native data: '+name);
   const prior=gl.getParameter(gl.COPY_READ_BUFFER_BINDING);
   try{
    gl.bindBuffer(gl.COPY_READ_BUFFER,buf);const sz=Number(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE));
    check(sz===attr.array.byteLength&&sz>0&&sz<25000000,'bad original buffer size');
    const b=new Uint8Array(sz);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,b);
    const cpu=new Uint8Array(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength);
    check(b.every((v,i)=>v===cpu[i]),'actual uploaded owner differs from visible CPU array');
    return {size:sz,itemSize:attr.itemSize,count:attr.count,normalized:attr.normalized,type,stride,bytes:bytes64(b)};
   }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,prior);}
  };
  const uniform=(name:string)=>{
   const loc=gl.getUniformLocation(pg,name);if(loc===null)return null;
   const v=gl.getUniform(pg,loc);if(ArrayBuffer.isView(v))return Array.from(v as Float32Array);return v;
  };
  const atts={position:at('position'),...(which==='road'?{roadSeatDelta:at('roadSeatDelta')}:{parkLayer:at('parkLayer')})};
  check(!!atts.position&&first>=0&&count>0&&first+count<=atts.position!.count&&count%3===0,'original drawn range truncated');
  const shaders=gl.getAttachedShaders(pg)?.map(s=>({kind:gl.getShaderParameter(s,gl.SHADER_TYPE),text:gl.getShaderSource(s)}));
  check(shaders?.length===2,'no native shader trace');
  return {which,first,count,mode,atts,shaders,modelWords:o.matrixWorld.elements.map(Math.fround),
    uniforms:Object.fromEntries(['modelMatrix','viewMatrix','modelViewMatrix','projectionMatrix','cameraPosition','roadSeatGain','parkAltitude'].map(k=>[k,uniform(k)])),
    axes:Array.from(gl.getParameter(gl.VIEWPORT)),sourceMode:o.userData.inlandMode??null,
    state:{sampleAlphaToCoverage:gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE),blend:gl.isEnabled(gl.BLEND),depthFunc:gl.getParameter(gl.DEPTH_FUNC)}};
 }
 return (draw:()=>void)=>{
  const d=state(),tr=Math.hypot(d.flight.x-start.x,d.flight.z-start.z);
  const m=owners();last={site:d.site,mode:d.mode,view:d.view,tr,road:!!m.road,parking:!!m.parking};
  if(refusal||queued||n>=2||d.mode!=='flight'||d.site!=='spinnakers-low'||d.view!==0||tr<windows[n][0]||!m.road||!m.parking){draw();return;}
  if(tr>windows[n][1]){refusal='both original native owners not submitted in preregistered window '+n;draw();return;}
  if(r.getRenderTarget()!==null||r.getPixelRatio()!==1||r.domElement.width!==1200||r.domElement.height!==760||!r.capabilities.logarithmicDepthBuffer||
     r.xr.isPresenting||r.getScissorTest()||T.REVISION!=='187'||camera.fov!==53){refusal='renderer profile';draw();return;}
  const old=r.renderBufferDirect,da=gl.drawArrays;let arm:{which:'road'|'parking';o:T.Mesh}|undefined;
  const seen:Partial<Record<'road'|'parking',ReturnType<typeof capture>>>={};
  r.renderBufferDirect=function(...args){
   const [c,s,g,mat,o,group]=args;const which=o===m.road?'road':o===m.parking?'parking':undefined;
   if(!which)return old.apply(r,args);
   if(c!==camera||s!==scene||g!==(o as T.Mesh).geometry||mat!==(o as T.Mesh).material||group!==null||g.index!==null){refusal='non-original tuple on receiver';return old.apply(r,args);}
   arm={which,o:o as T.Mesh};try{return old.apply(r,args);}finally{arm=undefined;}
  };
  gl.drawArrays=function(mode,first,count){
   if(arm&&!refusal)try{check(!seen[arm.which],'duplicate native owner');seen[arm.which]=capture(arm.which,arm.o,first,count,mode);}catch(e){refusal=String(e);}
   return da.call(gl,mode,first,count);
  };
  try{draw();}finally{gl.drawArrays=da;r.renderBufferDirect=old;}
  if(refusal||!seen.road||!seen.parking)return;
  try{
   queued={n:n++,travel:tr,flight:{x:d.flight.x,z:d.flight.z,y:d.flight.y},view:camera.matrixWorldInverse.elements.map(Math.fround),P:camera.projectionMatrix.elements.map(Math.fround),
           pWorld:camera.matrixWorld.elements.map(Math.fround),sourceIds:{road:'-10,2',parking:'-45,11'},seen,image:r.domElement.toDataURL('image/png')};
  }catch(e){refusal=String(e);}
 };
}
