/* Actual bound WebGL2 readback in a throwaway local test context. */
(()=>{
 const gl=WebGL2RenderingContext.prototype, frames=[], ids=new WeakMap(),maps=new WeakMap(),tasks=[];
 let next=0,rows=[],ordinal=0,armed=false;
 const key=o=>{if(!o)return 0;if(!ids.has(o))ids.set(o,++next);return ids.get(o);};
 const hash=b=>crypto.subtle.digest('SHA-256',b).then(o=>[...new Uint8Array(o)].map(v=>v.toString(16).padStart(2,'0')).join(''));
 const main=g=>g.canvas===document.querySelector('canvas#world')&&g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)===null;
 const doHash=(data,entry,name)=>tasks.push(hash(data).then(v=>entry[name]=v));
 const stockProgram=(g,p)=>{
  const x={program:key(p),linked:g.getProgramParameter(p,g.LINK_STATUS),shader:[]};
  for(const h of g.getAttachedShaders(p)??[]){
   const o={type:g.getShaderParameter(h,g.SHADER_TYPE)};
   doHash(new TextEncoder().encode(g.getShaderSource(h)),o,'sha256');x.shader.push(o);
  }
  return x;
 };
 const read=(g,b)=>{
  let found=maps.get(b);if(found)return found;
  const before=g.getParameter(g.COPY_READ_BUFFER_BINDING);
  try{
   g.bindBuffer(g.COPY_READ_BUFFER,b);
   const n=g.getBufferParameter(g.COPY_READ_BUFFER,g.BUFFER_SIZE);
   if(!Number.isInteger(n)||n<1||n>3e6)return;
   const v=new Uint8Array(n);g.getBufferSubData(g.COPY_READ_BUFFER,0,v);
   found={key:key(b),bytes:n};maps.set(b,found);
   doHash(v,found,'sha256');return found;
  }finally{g.bindBuffer(g.COPY_READ_BUFFER,before);}
 };
 const attrib=(g,p,name)=>{
  const i=g.getAttribLocation(p,name);
  if(i<0)return;
  const ptr=g.getVertexAttrib(i,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
  if(!ptr)return;
  return {size:g.getVertexAttrib(i,g.VERTEX_ATTRIB_ARRAY_SIZE),type:g.getVertexAttrib(i,g.VERTEX_ATTRIB_ARRAY_TYPE),
   normalized:g.getVertexAttrib(i,g.VERTEX_ATTRIB_ARRAY_NORMALIZED),stride:g.getVertexAttrib(i,g.VERTEX_ATTRIB_ARRAY_STRIDE),
   offset:g.getVertexAttribOffset(i,g.VERTEX_ATTRIB_ARRAY_POINTER),
   enabled:g.getVertexAttrib(i,g.VERTEX_ATTRIB_ARRAY_ENABLED),storage:read(g,ptr)};
 };
 const take=(g,tuple)=>{
  const o=ordinal++,draw=tuple[0],n=draw===0?tuple[3]:tuple[2];
  if(!(draw===0?[9258,24,5961,927].includes(n):[9234,75264].includes(n)))return;
  const p=g.getParameter(g.CURRENT_PROGRAM);if(!p)return;
  const role=g.getAttribLocation(p,'roadSurface')>=0?'road':g.getAttribLocation(p,'uv')>=0?'ground':undefined;
  if(!role||(role==='ground')!==(draw!==0&&n===75264))return;
  const vaos=g.getParameter(g.VERTEX_ARRAY_BINDING),names=role==='road'?['position','normal','color','roadSurface']:['position','uv'];
  const record={ordinal:o,tuple,role,vao:key(vaos),material:stockProgram(g,p),
   states:{depth:g.isEnabled(g.DEPTH_TEST),depthWrite:g.getParameter(g.DEPTH_WRITEMASK),depthFunc:g.getParameter(g.DEPTH_FUNC),
    alphaCoverage:g.isEnabled(g.SAMPLE_ALPHA_TO_COVERAGE),blend:g.isEnabled(g.BLEND),cull:g.isEnabled(g.CULL_FACE),
    offset:g.isEnabled(g.POLYGON_OFFSET_FILL),factor:g.getParameter(g.POLYGON_OFFSET_FACTOR),units:g.getParameter(g.POLYGON_OFFSET_UNITS)},
   attrs:Object.fromEntries(names.map(s=>[s,attrib(g,p,s)]))};
  if(draw!==0)record.index=read(g,g.getParameter(g.ELEMENT_ARRAY_BUFFER_BINDING));
  rows.push(record);
 };
 const clear=gl.clear,b=gl.drawArrays,e=gl.drawElements,bi=gl.drawArraysInstanced,ei=gl.drawElementsInstanced,readPixels=gl.readPixels;
 gl.clear=function(mask){
  if(armed&&main(this)&&(mask&this.COLOR_BUFFER_BIT)){rows=[];ordinal=0;}
  return Reflect.apply(clear,this,arguments);
 };
 gl.drawArrays=function(m,offset,n){const v=Reflect.apply(b,this,arguments);if(armed&&main(this))take(this,[0,m,offset,n]);return v;};
 gl.drawElements=function(m,n,t,p){const v=Reflect.apply(e,this,arguments);if(armed&&main(this))take(this,[1,m,n,t,p]);return v;};
 gl.drawArraysInstanced=function(){const v=Reflect.apply(bi,this,arguments);if(armed&&main(this))ordinal++;return v;};
 gl.drawElementsInstanced=function(){const v=Reflect.apply(ei,this,arguments);if(armed&&main(this))ordinal++;return v;};
 gl.readPixels=function(x,y,w,h){
  const v=Reflect.apply(readPixels,this,arguments);
  if(armed&&main(this)&&x===0&&y===0&&w===this.drawingBufferWidth&&h===this.drawingBufferHeight)frames.push(rows.slice());
  return v;
 };
 Object.defineProperties(window,{
  captureRoadABI:{value:()=>{if(armed)return false;armed=true;return true;}},
  roadNativeABI:{value:async()=>{armed=false;await Promise.all(tasks);return frames.slice();}},
 });
})();
