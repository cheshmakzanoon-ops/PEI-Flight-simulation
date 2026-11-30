/* Private external instrumentation for the fresh Maple overlay, not an application API or launcher. */
(() => {
 const h=WebGL2RenderingContext.prototype;
 const ids=new WeakMap(),schema=new WeakMap(),versions=new WeakMap(),snapshots=new WeakMap();
 let serial=0,armed=false,rows=[],frames=[],pending=[],bad=null;
 const uid=x=>{if(!x)return 0;if(!ids.has(x))ids.set(x,++serial);return ids.get(x);};
 const ver=x=>x?versions.get(x)??0:0;
 const key=x=>[uid(x),ver(x)];
 const sm=(x)=>crypto.subtle.digest('SHA-256',x).then(b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join(''));
 function versionTarget(g,t){
  const rs=[[g.ARRAY_BUFFER,g.ARRAY_BUFFER_BINDING],[g.ELEMENT_ARRAY_BUFFER,g.ELEMENT_ARRAY_BUFFER_BINDING],
   [g.COPY_WRITE_BUFFER,g.COPY_WRITE_BUFFER_BINDING],[g.COPY_READ_BUFFER,g.COPY_READ_BUFFER_BINDING],
   [g.PIXEL_PACK_BUFFER,g.PIXEL_PACK_BUFFER_BINDING],[g.PIXEL_UNPACK_BUFFER,g.PIXEL_UNPACK_BUFFER_BINDING],
   [g.UNIFORM_BUFFER,g.UNIFORM_BUFFER_BINDING],[g.TRANSFORM_FEEDBACK_BUFFER,g.TRANSFORM_FEEDBACK_BUFFER_BINDING]];
  const k=rs.find(x=>x[0]===t)?.[1],o=k?g.getParameter(k):null;
  if(o)versions.set(o,ver(o)+1);
 }
 for(const n of ['bufferData','bufferSubData','copyBufferSubData']){
  const f=h[n];h[n]=function(...args){const z=Reflect.apply(f,this,args);versionTarget(this,args[n==='copyBufferSubData'?1:0]);return z;};
 }
 const main=g=>g.canvas===document.querySelector('canvas#world')&&g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)===null;
 function meshBuffer(g,b,n){
  if(!b||!g.isBuffer(b))throw Error('missing exact native target buffer');
  let all=snapshots.get(b);
  if(!all){all=new Map();snapshots.set(b,all);}
  const typ=ver(b)+':'+n;
  if(all.has(typ))return all.get(typ);
  const old=g.getParameter(g.COPY_READ_BUFFER_BINDING),dst=new Uint8Array(n);
  try{
   g.bindBuffer(g.COPY_READ_BUFFER,b);
   if(g.getBufferParameter(g.COPY_READ_BUFFER,g.BUFFER_SIZE)!==n)throw Error('wrong wanted native buffer byte count');
   g.getBufferSubData(g.COPY_READ_BUFFER,0,dst);
  }finally{g.bindBuffer(g.COPY_READ_BUFFER,old);}
  const here={bytes:n,key:key(b),sha256:null};all.set(typ,here);
  pending.push(sm(dst).then(s=>here.sha256=s));return here;
 }
 function program(g,p){
  if(schema.has(p))return schema.get(p);
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('native unlinked draw');
  const sh=g.getAttachedShaders(p);
  if(sh?.length!==2)throw Error('non-tree two-stage shader count');
  const shader=sh.map(s=>{
   const type=g.getShaderParameter(s,g.SHADER_TYPE);
   const hash={type,sha256:null};
   pending.push(sm(new TextEncoder().encode(g.getShaderSource(s))).then(s=>hash.sha256=s));
   return hash;
  });
  const elems=new Map([[35674,2],[35675,3],[35676,4],[35685,2],[35686,2],[35687,3],[35688,3],[35689,4],[35690,4]]);
  const attrs=[];
  for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_ATTRIBUTES);i++){
   const a=g.getActiveAttrib(p,i),l=g.getAttribLocation(p,a.name);
   if(l<0){
    if(a.name==='gl_InstanceID'||a.name==='gl_VertexID')continue;
    throw Error('unexpected active attribute with no location '+a.name);
   }
   attrs.push({name:a.name,location:l,slots:(elems.get(a.type)??1)*a.size,shaderType:a.type});
  }
  attrs.sort((a,b)=>a.location-b.location);
  const u={},sam=[];
  const typ=new Map([[35678,g.TEXTURE_BINDING_2D],[35680,g.TEXTURE_BINDING_CUBE_MAP],[35679,g.TEXTURE_BINDING_3D],
   [36289,g.TEXTURE_BINDING_2D_ARRAY],[35682,g.TEXTURE_BINDING_2D],[36292,g.TEXTURE_BINDING_2D_ARRAY],
   [36298,g.TEXTURE_BINDING_2D],[36303,g.TEXTURE_BINDING_2D_ARRAY],[36306,g.TEXTURE_BINDING_2D],[36311,g.TEXTURE_BINDING_2D_ARRAY]]);
  for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){
   const r=g.getActiveUniform(p,i);if(!r)continue;
   if(typ.has(r.type)){
    const stem=r.name.replace(/\[0\]$/,'');
    for(let j=0;j<r.size;++j){
     const name=r.size===1?r.name:stem+'['+j+']',pos=g.getUniformLocation(p,name);
     if(pos!==null)sam.push([name,pos,typ.get(r.type)]);
    }
   }
   if(['projectionMatrix','viewMatrix','modelMatrix','modelViewMatrix','cameraPosition','mapleGroundGain'].includes(r.name)){
    const loc=g.getUniformLocation(p,r.name);if(loc!==null)u[r.name]=loc;
   }
  }
  const out={id:uid(p),shader,attrs,sam,u};schema.set(p,out);return out;
 }
 function read(g,p,loc){
  const v=g.getUniform(p,loc);return ArrayBuffer.isView(v)?Array.from(v):v;
 }
 const MS=(g,p,sc)=>{
  const o={},act=g.getParameter(g.ACTIVE_TEXTURE);
  try{
   for(const [n,p0,texture] of sc.sam){
    const slot=read(g,p,p0);
    if(!Number.isInteger(slot)||slot<0||slot>=g.getParameter(g.MAX_COMBINED_TEXTURE_IMAGE_UNITS))
     throw Error('invalid actual live sampler unit');
    g.activeTexture(g.TEXTURE0+slot);
    o[n]=[slot,uid(g.getParameter(texture)),uid(g.getParameter(g.SAMPLER_BINDING))];
   }
  }finally{g.activeTexture(act);}
  return o;
 };
 function storage(g,l){
  const b=g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
  const enable=g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_ENABLED);
  if(!enable)return {enable:false,current:Array.from(g.getVertexAttrib(l,g.CURRENT_VERTEX_ATTRIB))};
  if(!b)throw Error('native shader attribute missing live enabled storage '+l);
  return {enable:true,abi:[g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_SIZE),g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_TYPE),
   g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_NORMALIZED),g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_INTEGER),
   g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_DIVISOR),g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_STRIDE),
   g.getVertexAttribOffset(l,g.VERTEX_ATTRIB_ARRAY_POINTER)],key:key(b)};
 }
 const effective=(g)=>{
  const d=g.isEnabled(g.DEPTH_TEST),m=g.isEnabled(g.BLEND),f=g.isEnabled(g.CULL_FACE),o=g.isEnabled(g.POLYGON_OFFSET_FILL),s=g.isEnabled(g.SCISSOR_TEST);
  const st={depth:[d,g.getParameter(g.DEPTH_WRITEMASK),d?g.getParameter(g.DEPTH_FUNC):null],color:Array.from(g.getParameter(g.COLOR_WRITEMASK)),
   alphaCoverage:g.isEnabled(g.SAMPLE_ALPHA_TO_COVERAGE),cull:f?[g.getParameter(g.CULL_FACE_MODE),g.getParameter(g.FRONT_FACE)]:null,
   polygon:o?[g.getParameter(g.POLYGON_OFFSET_FACTOR),g.getParameter(g.POLYGON_OFFSET_UNITS)]:null,
   scissor:s?Array.from(g.getParameter(g.SCISSOR_BOX)):null,viewport:Array.from(g.getParameter(g.VIEWPORT)),
   dither:g.isEnabled(g.DITHER),stencil:g.isEnabled(g.STENCIL_TEST),
   blend:m?[g.BLEND_EQUATION_RGB,g.BLEND_EQUATION_ALPHA,g.BLEND_SRC_RGB,g.BLEND_DST_RGB,g.BLEND_SRC_ALPHA,g.BLEND_DST_ALPHA].map(i=>g.getParameter(i)):null};
  if(st.stencil)throw Error('unknown native stencil-controlled peer');
  return st;
 };
 const num=(a)=>Array.isArray(a)&&a.length===16;
 function draw(g,tuple){
  if(!armed||bad||!main(g))return;
  if(rows.length>=300)throw Error('actual native draw row cap');
  const vao=g.getParameter(g.VERTEX_ARRAY_BINDING),p=g.getParameter(g.CURRENT_PROGRAM),e=g.getParameter(g.ELEMENT_ARRAY_BUFFER_BINDING);
  if(!vao||!p||g.isContextLost())throw Error('empty native shader or VAO during the declared complete pass');
  const sc=program(g,p),st=effective(g);
  const attrs=Object.fromEntries(sc.attrs.map(a=>[a.name,[a.shaderType,Array.from({length:a.slots},(_,i)=>storage(g,a.location+i))]]));
  const row={tuple,shader:sc.shader,program:sc.id,vao:uid(vao),ebo:e?key(e):null,attrs,state:st,samplers:MS(g,p,sc)};
  const model=sc.u.modelMatrix&&read(g,p,sc.u.modelMatrix);
  const translation=num(model)?model.slice(12,15):null;
  const sameOwner=translation&&translation[0]===Math.fround(-947.4423062889116)&&translation[1]===0&&
    translation[2]===Math.fround(29028.43866986403);
  const stock=tuple.length===4&&tuple[0]===0&&tuple[1]===g.TRIANGLES&&tuple[2]===0&&tuple[3]===31812;
  const kept=tuple.length===5&&tuple[0]===1&&tuple[1]===g.TRIANGLES&&tuple[2]===31800&&tuple[3]===g.UNSIGNED_SHORT&&tuple[4]===0;
  const triplet=(n)=>{
   const lane=attrs[n],x=lane?.[1]?.[0];
   return lane?.[0]===g.FLOAT_VEC3&&lane[1].length===1&&x?.enable&&
    JSON.stringify(x.abi)===JSON.stringify([3,g.FLOAT,false,false,0,12,0]);
  };
  // A standard physically lit artist mesh may not use world position in its
  // linked program. Do not require an active modelMatrix on that mesh.
  const artwork=tuple.length===4&&tuple[0]===0&&tuple[1]===g.TRIANGLES&&tuple[2]===0&&tuple[3]===1308&&
   !attrs.topFlag&&triplet('position')&&triplet('normal')&&triplet('color')&&
   Object.hasOwn(sc.u,'projectionMatrix')&&Object.hasOwn(sc.u,'modelViewMatrix');
  const mine=(sameOwner&&(stock||kept))||artwork;
  if(mine){
   row.role=artwork?'lacardy-authored':'cornwall';
   const n=artwork?1308:31812,dims=artwork?{position:12,normal:12,color:12}:
    {position:12,uv:8,normal:12,color:12,topFlag:4,facadeStyle:1};
   row.binding=Object.fromEntries(Object.entries(dims).map(([name,width])=>{
    const z=sc.attrs.find(a=>a.name===name);
    if(!z||z.slots!==1||!attrs[name][1][0].enable)throw Error('Lacardy linked ABI '+name);
    return [name,meshBuffer(g,g.getVertexAttrib(z.location,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),n*width)];
   }));
   if(kept)row.binding.index=meshBuffer(g,e,31800*2);
   row.uniforms=Object.fromEntries(Object.entries(sc.u).map(([k,l])=>[k,read(g,p,l)]));
  }
  rows.push(row);
 }
 function guarded(f,g,args,tag){
  const out=Reflect.apply(f,g,args);try{draw(g,[tag,...args]);}catch(e){bad=String(e);}return out;
 }
 const aa=h.drawArrays,ee=h.drawElements,ai=h.drawArraysInstanced,ei=h.drawElementsInstanced;
 h.drawArrays=function(...a){return guarded(aa,this,a,0);};
 h.drawElements=function(...a){return guarded(ee,this,a,1);};
 h.drawArraysInstanced=function(...a){return guarded(ai,this,a,2);};
 h.drawElementsInstanced=function(...a){return guarded(ei,this,a,3);};
 const clear=h.clear,rp=h.readPixels;
 h.clear=function(mask){if(armed&&main(this)&&(mask&this.COLOR_BUFFER_BIT))rows=[];return Reflect.apply(clear,this,arguments);};
 h.readPixels=function(x,y,w,h){
  const out=Reflect.apply(rp,this,arguments);
  if(armed&&main(this)&&x===0&&y===0&&w===this.drawingBufferWidth&&h===this.drawingBufferHeight){
   if(frames.length>=16)bad='extra native readback frame cap';
   else frames.push({queue:rows.slice(),format:[this.RED_BITS,this.GREEN_BITS,this.BLUE_BITS,this.ALPHA_BITS,this.DEPTH_BITS,this.SAMPLES].map(i=>this.getParameter(i)),
      actualPixels:[this.drawingBufferWidth,this.drawingBufferHeight,innerWidth,innerHeight,devicePixelRatio],
      readFbo:uid(this.getParameter(this.READ_FRAMEBUFFER_BINDING))});
  }
  return out;
 };
 Object.defineProperties(window,{
  cornRoofPeerBegin:{value:()=>{if(armed)return false;armed=true;bad=null;rows=[];frames=[];pending=[];return true;}},
  cornRoofPeerEnd:{value:async()=>{armed=false;await Promise.all(pending);return {frames,error:bad};}},
 });
})();
