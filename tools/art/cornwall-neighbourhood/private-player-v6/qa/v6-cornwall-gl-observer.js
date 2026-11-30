/* External package QA only. Never supplied in the ZIP; native read, no application API. */
(cfg=>{
 const ids=new WeakMap(), epochs=new WeakMap(), bytes=new WeakMap(), programs=new WeakMap();
 const frames=[],events=[],leaks=new Set();
 let serial=0,seq=0,cur=null,error=null,overrun=false;
 const GL=WebGL2RenderingContext.prototype,raf=window.requestAnimationFrame,ds=GL.drawArrays,de=GL.drawElements;
 const pos=[1,0,0,0,0,1,0,0,0,0,1,0,Math.fround(-947.4423062889116),0,Math.fround(29028.43866986403),1];
 const pins=Object.freeze({
  position:'ff57e31b415c70459afa686b8fa6c0f9e9fccd64ac9369801fd0578d0ea0ee69',
  uv:'c27e6db31f4c567a05a6c6849a2dc4f36b7c2cbf2921e16f3753a17e5e78016c',
  normal:'2f129839807af61f007fcb86072bb4b785a9280210cb7720926cc9d9ff8ee223',
  color:'acce4f027605fb6acf6dc943393bd53e196d98892431b08502af1bc60840fc01',
  topFlag:'3eee0fc342312cf8bc4984f412745e12d924d8501a365d1de928452dadfea479',
  facadeStyle:'8d789244aec132c710e6016af1b2bb1163dac208d64bc04d8fa3df5da44d4391',
  cwRoofMark:'b5a8606f6c2acd9b2795855ef3d86a44fc0dad9ad5247fedcabea988baf832df',
 });
 const stock={0x8b31:'5525932130cc7d2aa34bf5b58f83fb48b956fad3f60c6f617b39ca96e857875d',
              0x8b30:'3f9e34cf6b5792411a4e7452dc984a1870239cf5e75ed07b775ef2bd25745c92'};
 const derived={0x8b31:'3ad94c747d3a17d5d89d1329109ab14c17631702a1f92ec99a46cb6514b61343',
                0x8b30:'00d546f1d5a298523f2d88bc1fe1f70c5a11658def16be9ab6ca9bb28c6d3449'};
 const eboPin='e326bc84a0a2a08f397dfd9f2933ceddf66dab462c40851ed04d955ac7ca3ff4';
 const artPins={
  position:'d17fe0b51fa37555b50fc23880691cda5ab2086b5f7f622f69388186cbbbe450',
  normal:'a0ea2e1b0d21c62d77c435e072bfaf0f003072e2fac4d4c29e63965af0e1466f',
  color:'cf1ef6f8357f2acc06b7b01359a7b2f25df18087424ec89b0f35df0052f24e58'};
 const artStages={35633:'acb604f23f1495e32292c7aabea510fd166d0c930631d5460c52ae649e012f7e',
   35632:'2a43a791538fd5961c4c0c5affc26f97b0b53360ed9414a9473d9897ada381df'};
 const decl={position:[3,5126],uv:[2,5126],normal:[3,5126],color:[3,5126],topFlag:[1,5126],facadeStyle:[1,5121],cwRoofMark:[1,5121]};
 const hash=(a,record)=>crypto.subtle.digest('SHA-256',a).then(b=>{
  record.sha=Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
 },e=>{error=String(e);});
 const id=x=>{if(!x)return 0;if(!ids.has(x))ids.set(x,++serial);return ids.get(x);};
 const eq=(a,b)=>a?.length===b.length&&a.every((x,i)=>x===b[i]);
 const current=(g,p,loc,n)=>{
  if(loc===null)return null;
  const x=g.getUniform(p,loc);
  return n?ArrayBuffer.isView(x)&&x.length===n&&x.every(Number.isFinite)?Array.from(x):null:x;
 };
 function written(g,target){
  const t=[[g.ARRAY_BUFFER,g.ARRAY_BUFFER_BINDING],[g.ELEMENT_ARRAY_BUFFER,g.ELEMENT_ARRAY_BUFFER_BINDING],
   [g.COPY_READ_BUFFER,g.COPY_READ_BUFFER_BINDING],[g.COPY_WRITE_BUFFER,g.COPY_WRITE_BUFFER_BINDING],[g.PIXEL_PACK_BUFFER,g.PIXEL_PACK_BUFFER_BINDING],
   [g.PIXEL_UNPACK_BUFFER,g.PIXEL_UNPACK_BUFFER_BINDING],[g.TRANSFORM_FEEDBACK_BUFFER,g.TRANSFORM_FEEDBACK_BUFFER_BINDING],[g.UNIFORM_BUFFER,g.UNIFORM_BUFFER_BINDING]].find(x=>x[0]===target);
  const b=t&&g.getParameter(t[1]);if(b)epochs.set(b,(epochs.get(b)??0)+1);
 }
 for(const k of ['bufferData','bufferSubData','copyBufferSubData']){
  const f=GL[k];GL[k]=function(...a){const r=Reflect.apply(f,this,a);written(this,a[k==='copyBufferSubData'?1:0]);return r;};
 }
 function readBytes(g,b,len){
  const e=epochs.get(b)??0,k=e+':'+len;
  let map=bytes.get(b);if(!map){map=new Map();bytes.set(b,map);}
  if(map.has(k))return map.get(k);
  const out={id:id(b),epoch:e,length:len,sha:null},target=g.COPY_READ_BUFFER,was=g.getParameter(g.COPY_READ_BUFFER_BINDING);
  try{
   g.bindBuffer(target,b);
   if(g.getBufferParameter(target,g.BUFFER_SIZE)!==len)throw Error('wrong real buffer extent');
   const a=new Uint8Array(len);g.getBufferSubData(target,0,a);hash(a,out);
  }finally{g.bindBuffer(target,was);}
  map.set(k,out);return out;
 }
 function program(g,p){
  if(programs.has(p))return programs.get(p);
  const own=g.getProgramParameter(p,g.LINK_STATUS);
  if(!own)throw Error('unlinked q031111 native program');
  const sh=g.getAttachedShaders(p);if(!sh||sh.length!==2)throw Error('foreign active shader shape');
  const stages=sh.map(s=>{
   const typ=g.getShaderParameter(s,g.SHADER_TYPE),src=g.getShaderSource(s),record={typ,sha:null};
   if(!src?.startsWith('#version 300 es'))throw Error('not actual GLSL ES300 for Cornwall');
   hash(new TextEncoder().encode(src),record);return record;
  });
  const u=Object.fromEntries(['P','V','M','E','gain','log','MV'].map((k,i)=>[k,g.getUniformLocation(p,['projectionMatrix','viewMatrix','modelMatrix','cameraPosition','cwRoofGain','logDepthBufFC','modelViewMatrix'][i])]));
  const attrs={};
  for(let j=0;j<g.getProgramParameter(p,g.ACTIVE_ATTRIBUTES);j++){
   const r=g.getActiveAttrib(p,j);if(!r)throw Error('missing active q attribute');
   const l=g.getAttribLocation(p,r.name);
   if(l<0&&(r.name==='gl_InstanceID'||r.name==='gl_VertexID'))continue;
   if(l<0||!decl[r.name]||r.size!==1)throw Error('foreign renderer attribute '+r.name);
   attrs[r.name]=[l,r.type];
  }
  const info={stages,u,attrs};programs.set(p,info);return info;
 }
 function inspect(g,kind){
  if(!cur||!g.canvas.matches('canvas#world'))return;
  const p=g.getParameter(g.CURRENT_PROGRAM);if(!p)return;
  const mt=g.getUniformLocation(p,'modelMatrix');
  const M0=current(g,p,mt,16);
  if(kind!=='artist'&&!eq(M0,pos)||kind==='artist'&&M0!==null&&!eq(M0,pos))return;
  if(g.isContextLost())throw Error('context lost');
  const vao=g.getParameter(g.VERTEX_ARRAY_BINDING),e=g.getParameter(g.ELEMENT_ARRAY_BUFFER_BINDING);
  const info=program(g,p),q=info.u;
  const gain=current(g,p,q.gain),variant=q.gain!==null;
  if(kind==='artist'&&variant||kind==='indexed'&&gain!==1)throw Error('mixed native pass role');
  if((gain!==null&&gain!==0&&gain!==1)||variant!==('cwRoofMark'in info.attrs))throw Error('unexpected roof role/gain ABI');
  const P=current(g,p,q.P,16),V=current(g,p,q.V,16),M=current(g,p,q.M,16),eye=current(g,p,q.E,3),log=current(g,p,q.log);
  const MV=current(g,p,q.MV,16);
  if(!P||typeof log!=='number'||!Number.isFinite(log)||
     (kind==='artist'?!MV:(!V||!M||!eye)))throw Error('missing actual linked Cornwall matrices');
  const box=g.canvas.getBoundingClientRect(),c=g.canvas;
  const size=[innerWidth,innerHeight,devicePixelRatio,c.width,c.height,c.clientWidth,c.clientHeight,box.x,box.y,box.width,box.height,g.drawingBufferWidth,g.drawingBufferHeight];
  const fmt=[g.RED_BITS,g.GREEN_BITS,g.BLUE_BITS,g.ALPHA_BITS,g.DEPTH_BITS,g.SAMPLES].map(k=>g.getParameter(k));
  const v=g.getParameter(g.VIEWPORT);
  if(!vao||!!e!==(kind==='indexed')||g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)||g.getParameter(g.READ_FRAMEBUFFER_BINDING)||
   !eq(size,[cfg.w,cfg.h,1,cfg.w,cfg.h,cfg.w,cfg.h,0,0,cfg.w,cfg.h,cfg.w,cfg.h])||!eq(fmt,[8,8,8,8,24,4])||!eq(Array.from(v),[0,0,cfg.w,cfg.h])||
   !g.isEnabled(g.DEPTH_TEST)||g.getParameter(g.DEPTH_FUNC)!==g.LEQUAL||!g.getParameter(g.DEPTH_WRITEMASK)||
   !Array.from(g.getParameter(g.COLOR_WRITEMASK)).every(x=>x)||
   [g.BLEND,g.STENCIL_TEST,g.SCISSOR_TEST,g.POLYGON_OFFSET_FILL,g.SAMPLE_ALPHA_TO_COVERAGE].some(x=>g.isEnabled(x))||
   g.isEnabled(g.CULL_FACE)!==(kind==='artist')||kind==='artist'&&
   (g.getParameter(g.CULL_FACE_MODE)!==g.BACK||g.getParameter(g.FRONT_FACE)!==g.CCW))
       throw Error('nonliteral native default raster/state or indexed q031111');
  const keys=kind==='artist'?Object.keys(artPins):Object.keys(decl).filter(k=>variant||k!=='cwRoofMark');
  if(!eq(Object.keys(info.attrs).sort(),keys.slice().sort()))throw Error('missing q attribute bank');
  const lanes={};
  for(const k of keys){
   const [w,t]=decl[k],[l,st]=info.attrs[k],C=g.getVertexAttrib.bind(g);
   const step=w*(t===g.FLOAT?4:1);
   const abi=[C(l,g.VERTEX_ATTRIB_ARRAY_SIZE),C(l,g.VERTEX_ATTRIB_ARRAY_TYPE),C(l,g.VERTEX_ATTRIB_ARRAY_NORMALIZED),
    C(l,g.VERTEX_ATTRIB_ARRAY_INTEGER),C(l,g.VERTEX_ATTRIB_ARRAY_DIVISOR),C(l,g.VERTEX_ATTRIB_ARRAY_STRIDE),g.getVertexAttribOffset(l,g.VERTEX_ATTRIB_ARRAY_POINTER)];
   const b=C(l,g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
   if(!b||!C(l,g.VERTEX_ATTRIB_ARRAY_ENABLED)||st!==[0,g.FLOAT,g.FLOAT_VEC2,g.FLOAT_VEC3][w]||
     !eq(abi,[w,t,false,false,0,step,0]))throw Error('invalid real q lane '+k+' '+abi);
   lanes[k]=readBytes(g,b,(kind==='artist'?1308:31812)*step);
  }
  if(new Set(Object.values(lanes).map(x=>x.id)).size!==keys.length)throw Error('unexpected shared buffer on q031111');
  cur.draw.push({kind,gain,program:id(p),vao:id(vao),P,V,M,MV,eye,log,fmt,size,lanes,stages:info.stages,ebo:e?readBytes(g,e,63600):null});
 }
 GL.drawArrays=function(mode,first,count){
  const r=Reflect.apply(ds,this,arguments);
  if(mode===4&&first===0&&(count===31812||count===1308))try{inspect(this,count===1308?'artist':'arrays');}catch(e){error=String(e);}
  return r;
 };
 GL.drawElements=function(mode,count,type,offset){
  const r=Reflect.apply(de,this,arguments);
  if(mode===4&&count===31800&&type===5123&&offset===0)try{inspect(this,'indexed');}catch(e){error=String(e);}
  return r;
 };
 const txt=x=>x?.textContent?.replace(/\s+/g,' ').trim()??'';
 const show=x=>!!x&&x.getClientRects().length>0&&getComputedStyle(x).visibility!=='hidden';
 // UI.setCamera renders the exact camera text plus a real kbd hint.
 // Certify its literal structure while preserving the raw label for archive.
 function live(){
  const el=document.querySelector('#view'),rawView=txt(el),hints=el?.querySelectorAll('kbd');
  const hint=hints?.length===1?txt(hints[0]):null;
  const known=['Chase','Cockpit','Wide chase','Scenery'];
  const view=known.find(x=>rawView===x+' V'&&hint==='V')??'';
  return {view,rawView,dispatch:show(document.querySelector('#dispatch'))};
 }
 function exact(r){
  const artist=r.kind==='artist',source=artist?artPins:pins,stages=artist?artStages:r.gain===null?stock:derived;
  return (r.ebo?.sha??null)===(r.kind==='indexed'?eboPin:null)&&
   Object.values(r.lanes).length===(artist?3:r.gain===null?6:7)&&
   Object.entries(r.lanes).every(([k,v])=>v.sha===source[k])&&
   r.stages.length===2&&r.stages.every(v=>stages[v.typ]===v.sha);
 }
 function snapshots(from=0,full=false){
  const keep=frames.filter(f=>f.seq>from), counts=[0,0,0,0,0], observed=[0,0,0,0,0];
  for(const frame of keep)for(const r of frame.draw){const k=r.kind==='artist'?4:r.kind==='indexed'?3:r.gain===null?0:r.gain===0?1:2;observed[k]++;if(exact(r))counts[k]++;}
  const last=keep.at(-1)?.draw.find(x=>x.kind!=='artist')?.eye??null;
  return {frame:seq,error,overrun,events,leaks:[...leaks],exact:counts,observed,last,...live(),
   ...(full?{frames:keep.map(f=>({...f,draw:f.draw.map(x=>({...x,exact:exact(x)}))}))}:{})};
 }
 Object.defineProperty(window,'__externalCornwallV6Native',{value:snapshots});
 window.requestAnimationFrame=function(cb){
  return Reflect.apply(raf,this,[function(ts){
   const old=cur; if(!old)cur={seq:++seq,ms:ts,...live(),eventN:events.length,draw:[]};
   try{return Reflect.apply(cb,this,arguments);}
   finally{if(!old){const q=cur;cur=null;Object.assign(q,live());
    for(const k of cfg.forbidden)if(k in window)leaks.add(k);
    if(q.draw.length){if(frames.length>=2600)overrun=true;else frames.push(q);}
   }}
  }]);
 };
 document.addEventListener('click',e=>{
  const b=e.target?.closest?.('#dispatch #start,#dispatch #cornwall-roof-begin');if(b)
   events.push({id:b.id,trusted:e.isTrusted,repeat:false,seq,when:performance.now(),ready:!b.hidden&&!b.disabled&&show(b),...live()});
 },true);
 document.addEventListener('keydown',e=>{
  if(e.code==='KeyV'||e.code==='KeyP')events.push({id:e.code,trusted:e.isTrusted,repeat:e.repeat,seq,when:performance.now(),...live()});
 },true);
})
