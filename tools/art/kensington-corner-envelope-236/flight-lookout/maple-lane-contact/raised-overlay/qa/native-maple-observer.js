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
 const uniforms=(g,p)=>{
  const get=n=>{const u=g.getUniformLocation(p,n);if(!u)return;
   const a=g.getUniform(p,u);return ArrayBuffer.isView(a)?Array.from(a):a;};
  const matrices=Object.fromEntries(['projectionMatrix','viewMatrix','modelMatrix','modelViewMatrix','normalMatrix','cameraPosition'].flatMap(n=>{
   const x=get(n);return x===undefined?[]:[[n,x]];
  }));
  const active=g.getParameter(g.ACTIVE_TEXTURE),samplers={};
  const types=new Map([[g.SAMPLER_2D,g.TEXTURE_BINDING_2D],[g.SAMPLER_CUBE,g.TEXTURE_BINDING_CUBE_MAP],
    [g.SAMPLER_2D_ARRAY,g.TEXTURE_BINDING_2D_ARRAY],[g.SAMPLER_3D,g.TEXTURE_BINDING_3D],
    [g.SAMPLER_2D_SHADOW,g.TEXTURE_BINDING_2D],[g.SAMPLER_2D_ARRAY_SHADOW,g.TEXTURE_BINDING_2D_ARRAY]]);
  try{
   for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){
    const u=g.getActiveUniform(p,i),type=u&&types.get(u.type);
    if(!type||u.size!==1)continue;
    const slot=get(u.name);
    if(!Number.isSafeInteger(slot)||slot<0||slot>=g.getParameter(g.MAX_COMBINED_TEXTURE_IMAGE_UNITS))continue;
    g.activeTexture(g.TEXTURE0+slot);
    samplers[u.name]=[slot,key(g.getParameter(type))];
   }
  }finally{g.activeTexture(active);}
  return {matrices,samplers,mapleGroundGain:get('mapleGroundGain')??null};
 };
 const take=(g,tuple)=>{
  const o=ordinal++,draw=tuple[0],n=draw===0?tuple[3]:tuple[2];
  if(!(draw===0?[9258,1524].includes(n):n===75264))return;
  const p=g.getParameter(g.CURRENT_PROGRAM);if(!p)return;
  const role=n===1524&&g.getAttribLocation(p,'uv')>=0?'overlay':g.getAttribLocation(p,'roadSurface')>=0?'road':g.getAttribLocation(p,'uv')>=0?'ground':undefined;
  if(!role||(role==='ground')!==(draw!==0&&n===75264))return;
  const xyz=g.getUniformLocation(p,'modelMatrix');if(!xyz)return;
  const transform=g.getUniform(p,xyz);
  if((role==='ground'||role==='overlay')&&(Math.abs(transform[12]+33511.66958390932)>.005||Math.abs(transform[14]-6568.609494547921)>.005))return;
  if(role==='road'&&(transform[12]!==-32500||transform[14]!==7500))return;
  const vaos=g.getParameter(g.VERTEX_ARRAY_BINDING),names=role==='road'?['position','normal','color','roadSurface']:['position','uv','mapleRoadbedChart'];
  const record={ordinal:o,tuple,role,model:[...transform],vao:key(vaos),material:stockProgram(g,p),uniforms:uniforms(g,p),
   states:{depth:g.isEnabled(g.DEPTH_TEST),depthWrite:g.getParameter(g.DEPTH_WRITEMASK),depthFunc:g.getParameter(g.DEPTH_FUNC),
    alphaCoverage:g.isEnabled(g.SAMPLE_ALPHA_TO_COVERAGE),blend:g.isEnabled(g.BLEND),cull:g.isEnabled(g.CULL_FACE),
    colorMask:[...g.getParameter(g.COLOR_WRITEMASK)],scissor:g.isEnabled(g.SCISSOR_TEST),
    viewport:[...g.getParameter(g.VIEWPORT)],offset:g.isEnabled(g.POLYGON_OFFSET_FILL),factor:g.getParameter(g.POLYGON_OFFSET_FACTOR),units:g.getParameter(g.POLYGON_OFFSET_UNITS)},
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
  captureRoadABI:{value:()=>{if(armed)return false;frames.length=0;tasks.length=0;armed=true;return true;}},
  roadNativeABI:{value:async()=>{armed=false;await Promise.all(tasks);return frames.slice();}},
 });
})();
