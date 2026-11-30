/* External, non-delivered WebGL2 observer; zero calls to app debug/flight APIs. */
(cfg => {
 const ids=new WeakMap(), epochs=new WeakMap(), content=new WeakMap();
 let nextId=0, seq=0, frame=null, first=null, error=null, overrun=false;
 const frames=[],events=[],leaks=new Set();
 const B=WebGL2RenderingContext.prototype,dA=B.drawArrays,dE=B.drawElements,raf=window.requestAnimationFrame;
 const SHA={
  old:'c36e0eebbe4d8921bcb9231d793d5c94c81a93d33acabbd7b4e014feff2f3ddf',
  e:'d75dfbcc936ee847617d7e38b8a4b5d6663b76c89ed7c2688db9d939515b769b',
  P:'22a303206cfc105cb7d8ef800ca3318bfaa759e82e697084c5d01604bd92bdd1',
  N:'072b6278349ca768d5f475d7e7f563d9bd9d554a62fc53a5af78ac509789f5dd',
  F:'883ccbed2a7a64635e7a025a6d20374f77b0b5a45a48d540f550c57bcf89e8f3',
  J:'f993754979d46bf0be30b65dedd7c3d20d5a4e0908e9b2ab5c269fd28c1d17be',
 };
 const id=b=>{if(!b)return 0;if(!ids.has(b))ids.set(b,++nextId);return ids.get(b);};
 const eq=(u,v)=>u.length===v.length&&u.every((k,i)=>Object.is(k,v[i]));
 const program=(g,p,k)=>{const l=g.getUniformLocation(p,k);if(l===null)return null;const m=g.getUniform(p,l);
  return m instanceof Float32Array&&m.length===16&&m.every(Number.isFinite)?Array.from(m):null;};
 const aM=[1,0,0,0,0,1,0,0,0,0,1,0,Math.fround(-35005.16259676461),0,Math.fround(6886.095655302002),1];
 function probe(g,b,n){
  const e=epochs.get(b)||0,k=e+':'+n;
  let c=content.get(b);if(!c){c=new Map();content.set(b,c);}
  if(c.has(k))return c.get(k);
  const p={status:'bad',epoch:e,sha:null,id:id(b)};c.set(k,p);
  const t=g.COPY_READ_BUFFER,was=g.getParameter(g.COPY_READ_BUFFER_BINDING);
  try{g.bindBuffer(t,b);if(g.getBufferParameter(t,g.BUFFER_SIZE)!==n)return p;
   const v=new Uint8Array(n);g.getBufferSubData(t,0,v);p.status='wait';
   crypto.subtle.digest('SHA-256',v).then(x=>{p.sha=Array.from(new Uint8Array(x),q=>q.toString(16).padStart(2,'0')).join('');p.status='done';},()=>{p.status='bad';});
  }finally{g.bindBuffer(t,was);}
  return p;
 }
 function attr(g,p,name,w,count){
  const l=g.getAttribLocation(p,name);
  if(l<0||!g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_ENABLED)||
     g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_TYPE)!==g.FLOAT||
     g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_SIZE)!==w||
     g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_NORMALIZED)||
     g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_INTEGER)||
     g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_DIVISOR)!==0||
     ![0,w*4].includes(g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_STRIDE))||
     g.getVertexAttribOffset(l,g.VERTEX_ATTRIB_ARRAY_POINTER)!==0)return null;
  const b=g.getVertexAttrib(l,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
  return b?probe(g,b,count*w*4):null;
 }
 function bufferMut(g,t){
  // The probe borrows COPY_READ only. Existing renderer stores are unchanged.
  const binds=new Map([[g.ARRAY_BUFFER,g.ARRAY_BUFFER_BINDING],[g.ELEMENT_ARRAY_BUFFER,g.ELEMENT_ARRAY_BUFFER_BINDING],
  [g.COPY_READ_BUFFER,g.COPY_READ_BUFFER_BINDING],[g.COPY_WRITE_BUFFER,g.COPY_WRITE_BUFFER_BINDING],
  [g.PIXEL_PACK_BUFFER,g.PIXEL_PACK_BUFFER_BINDING],[g.PIXEL_UNPACK_BUFFER,g.PIXEL_UNPACK_BUFFER_BINDING],
  [g.TRANSFORM_FEEDBACK_BUFFER,g.TRANSFORM_FEEDBACK_BUFFER_BINDING],[g.UNIFORM_BUFFER,g.UNIFORM_BUFFER_BINDING]]);
  const loc=binds.get(t),b=loc&&g.getParameter(loc);if(b)epochs.set(b,(epochs.get(b)||0)+1);
 }
 for(const k of ['bufferData','bufferSubData','copyBufferSubData']){
  const f=B[k];B[k]=function(...v){const x=Reflect.apply(f,this,v);bufferMut(this,v[k==='copyBufferSubData'?1:0]);return x;};
 }
 function inspect(g,which){
  if(!frame||!g.canvas.matches('canvas#world'))return;
  if(g.isContextLost())throw Error('context lost');
  const p=g.getParameter(g.CURRENT_PROGRAM),vao=g.getParameter(g.VERTEX_ARRAY_BINDING);
  if(!p)return;
  const charts=['ptFacadeChart','ptJoineryChart'].map(x=>g.getAttribLocation(p,x));
  if(which===2&&charts.every(x=>x<0))return; // e.g. innocent 2796-count stock
  const e=g.getParameter(g.ELEMENT_ARRAY_BUFFER_BINDING);
  const P=program(g,p,'projectionMatrix'),V=program(g,p,'viewMatrix'),M=program(g,p,'modelMatrix'),MV=program(g,p,'modelViewMatrix');
  const rec={which,program:id(p),vao:id(vao),P,V,M,MV,parts:[],shape:true};
  if(which===2)frame.candidate++;
  const fbo=[g.getParameter(g.DRAW_FRAMEBUFFER_BINDING),g.getParameter(g.READ_FRAMEBUFFER_BINDING)];
  const c=g.canvas,r=c.getBoundingClientRect();
  const size=[innerWidth,innerHeight,devicePixelRatio,c.width,c.height,c.clientWidth,c.clientHeight,r.x,r.y,r.width,r.height,g.drawingBufferWidth,g.drawingBufferHeight];
  const fmt=[g.RED_BITS,g.GREEN_BITS,g.BLUE_BITS,g.ALPHA_BITS,g.DEPTH_BITS,g.SAMPLES].map(k=>g.getParameter(k));
  rec.size=size;rec.fmt=fmt;
  rec.shape=!!vao&&g.getProgramParameter(p,g.LINK_STATUS)===true&&!fbo.some(Boolean)&&
   eq(size,[cfg.w,cfg.h,1,cfg.w,cfg.h,cfg.w,cfg.h,0,0,cfg.w,cfg.h,cfg.w,cfg.h])&&
   eq(fmt,[8,8,8,8,24,4])&&eq(Array.from(g.getParameter(g.VIEWPORT)),[0,0,cfg.w,cfg.h])&&!!P;
  if(which===0||which===1){
   rec.shape=rec.shape&&!!V&&!!M&&eq(M,aM)&&(which===0?e===null:!!e);
   rec.parts=[['old',attr(g,p,'position',3,28686)],...(which===1?[['e',e&&probe(g,e,28626*2)]]:[])];
  }else{
   rec.shape=rec.shape&&e===null&&!!MV&&charts.every(x=>x>=0);
   const n=2796;
   rec.parts=[['P',attr(g,p,'position',3,n)],['N',attr(g,p,'normal',3,n)],
              ['F',attr(g,p,'ptFacadeChart',4,n)],['J',attr(g,p,'ptJoineryChart',4,n)]];
  }
  frame.draw.push(rec);
 }
 function after(g,which){
  try{inspect(g,which);}catch(e){error=String(e);}
 }
 B.drawArrays=function(mode,start,count){
  const y=Reflect.apply(dA,this,arguments);
  if(mode===4&&start===0){if(count===28686)after(this,0);if(count===2796)after(this,2);}
  return y;
 };
 B.drawElements=function(mode,count,type,offset){
  const y=Reflect.apply(dE,this,arguments);
  if(mode===4&&count===28626&&type===5123&&offset===0)after(this,1);
  return y;
 };
 function label(el){return el?.textContent?.replace(/\s+/g,' ').trim()??'';}
 function live(){const d=document.querySelector('#dispatch'),v=document.querySelector('#view');
  return {view:label(v),dispatch:!!d&&d.getClientRects().length>0};}
 const short=r=>({role:r.which,shape:r.shape,program:r.program,vao:r.vao,P:r.P,V:r.V,M:r.M,MV:r.MV,size:r.size,fmt:r.fmt,
  parts:Object.fromEntries(r.parts),exact:r.shape&&r.parts.every(([k,p])=>p?.status==='done'&&p.sha===SHA[k])});
 function snapshot(from=0,full=false){
  const list=frames.filter(f=>f.seq>from);
  if(full)return {frame:seq,error,overrun,events,leaks:[...leaks],frames:list.map(f=>({...f,draw:f.draw.map(short)})),...live()};
  const exact=[0,0,0], observed=[0,0,0];
  for(const f of list){for(const d of f.draw){observed[d.which]++;if(short(d).exact)exact[d.which]++;}}
  return {frame:seq,error,overrun,events,leaks:[...leaks],exact,observed,
   paired:list.filter(f=>f.draw.some(r=>r.which===1&&short(r).exact)&&f.draw.some(r=>r.which===2&&short(r).exact)).length,...live()};
 }
 Object.defineProperty(window,'__v4ExternalNativeReview',{value:snapshot});
 window.requestAnimationFrame=function(cb){
   return Reflect.apply(raf,this,[function(ts){
    const old=frame;let n=old;
    if(!old)n=frame={seq:++seq,ms:ts,...live(),eventN:events.length,draw:[],candidate:0};
    try{return Reflect.apply(cb,this,arguments);}
    finally{if(!old){
     frame=null;const mode=live();n.view=mode.view;n.dispatch=mode.dispatch;
     for(const f of cfg.forbidden)if(f in window)leaks.add(f);
     if(n.draw.length){if(frames.length>=2200)overrun=true;else frames.push(n);}
    }}
   }]);
 };
 document.addEventListener('click',e=>{
  const b=e.target?.closest?.('#dispatch #start,#dispatch #four-port-begin');
  if(!b)return;
  events.push({kind:'click',id:b.id,trusted:e.isTrusted,repeat:false,seq,when:performance.now(),...live()});
 },true);
 document.addEventListener('keydown',e=>{
  if(e.code==='KeyV'||e.code==='KeyP')
   events.push({kind:'key',id:e.code,trusted:e.isTrusted,repeat:e.repeat,seq,when:performance.now(),...live()});
 },true);
})
