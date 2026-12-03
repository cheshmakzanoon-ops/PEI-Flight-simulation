/** Detached candidate for product QA, not deployed. Observe old and proposed
 * q through the renderer's ordinary sort boundary. No marked colors or
 * repeated ordinary per-frame rendering after prewarm. */
import {ACESFilmicToneMapping,BufferAttribute,BufferGeometry,Mesh,Object3D,PerspectiveCamera,REVISION,Scene,ShaderMaterial,SRGBColorSpace,WebGLRenderer} from 'three';
import {broadMatteDraw,broadMatteSlot} from '../render/georgetown-matte/broad-slot.ts';
import {captureBroadNative,exactBroadUploads,type BroadNative,type BroadUpload} from '../render/georgetown-matte/broad-native.ts';
import {forkVariants,originalChurchIndex,ownedAlternate,type ReadyOwner} from './owner.ts';
import {supportsOpaqueCoverage} from '../render/opaque-coverage-alpha.ts';
import {boundNativeMatrices} from './matrix-words.ts';
import {canProvePreviewWarm,isBoundPreviewDispatch,mayAcceptPreviewStart,type GeorgetownIdle as Actual} from './dispatch-ready.ts';
import {GEORGETOWN_PREVIEW_VIEWPORTS,type GeorgetownPreviewViewport} from './preview-viewport.ts';
type Install={
 q:ReadyOwner; stock:BufferGeometry; alt:BufferGeometry; original:ShaderMaterial; coat:ShaderMaterial; gain:{value:number};
 stable:()=>boolean; reset:()=>void; stockNative?:{program:WebGLProgram;vao:WebGLVertexArrayObject;ebo:WebGLBuffer;position:WebGLBuffer};
 native?:{program:WebGLProgram; vao:WebGLVertexArrayObject; ebo:WebGLBuffer; carrier:WebGLBuffer; slot:number};
};
const exact=(q:Mesh,g:BufferGeometry,m:ShaderMaterial,s:Scene)=>
  q.geometry===g&&q.material===m&&q.parent===s&&q.visible&&q.onBeforeRender===Object3D.prototype.onBeforeRender&&q.onAfterRender===Object3D.prototype.onAfterRender;
export function makeOrdinaryEnvelopeCandidate(r:WebGLRenderer,s:Scene,c:PerspectiveCamera,viewport:GeorgetownPreviewViewport,owner:()=>ReadyOwner|undefined,frame:()=>Actual,matteGround?:()=>boolean){
 if(!GEORGETOWN_PREVIEW_VIEWPORTS.includes(viewport))return;
 const {width:W,height:H,dpr:D}=viewport;
 const g=r.getContext();
 if(!(g instanceof WebGL2RenderingContext))return;
 const gl=g;
 let seat:Install|undefined,phase:'waiting'|'ready'|'painted'|'stock'='waiting',started=false,closed=false;
 let strokes=0,warm=0,consecutiveOldReady=0;
 type Matte={geometry:BufferGeometry;material:ShaderMaterial;current:()=>boolean;dispose:()=>void;linked:WebGLProgram;native?:BroadNative};
 const matte=matteGround?broadMatteSlot<Matte>(()=>seat):undefined;
 const remote=new AbortController();
 const removeMatte=()=>{remote.abort();matte?.close();};
 const raster=()=>{
  const b=r.domElement.getBoundingClientRect(),a=gl.getContextAttributes(),v=gl.getParameter(gl.VIEWPORT);
  return REVISION==='187'&&r.getRenderTarget()===null&&!r.xr.isPresenting&&!s.overrideMaterial&&!gl.isContextLost()&&
   r.capabilities.logarithmicDepthBuffer&&!c.reversedDepth&&!r.shadowMap.enabled&&c.layers.mask===1&&
   c.fov===53&&c.zoom===1&&c.near===.08&&c.far===350000&&c.aspect===W/H&&
   r.getPixelRatio()===D&&devicePixelRatio===D&&b.x===0&&b.y===0&&b.width===W&&b.height===H&&
   gl.drawingBufferWidth===W&&gl.drawingBufferHeight===H&&v[0]===0&&v[1]===0&&v[2]===W&&v[3]===H&&
   gl.getParameter(gl.DEPTH_BITS)===24&&gl.getParameter(gl.ALPHA_BITS)===8&&gl.getParameter(gl.SAMPLES)===4&&
   gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null&&
   a?.alpha===true&&a.depth&&a.antialias&&r.autoClear&&r.autoClearDepth&&r.autoClearColor&&r.sortObjects&&
   !r.getScissorTest()&&!r.localClippingEnabled&&!r.clippingPlanes.length&&
   r.outputColorSpace===SRGBColorSpace&&r.toneMapping===ACESFilmicToneMapping&&r.toneMappingExposure===1&&supportsOpaqueCoverage(gl);
 };
 const current=(u:Install)=>owner()===u.q&&u.q.still()&&
   exact(u.q.mesh,u.stock,u.original,s)&&u.stable()&&raster();
 const keep=(g:BufferGeometry)=>{
  const i=g.index;
  if(!i)return undefined;
  const keys=Object.keys(g.attributes).sort().join(','),refs=Object.entries(g.attributes).map(([k,a])=>({k,a}));
  if(refs.some(({a})=>!(a instanceof BufferAttribute)))return undefined;
  const frozen=[...refs.map(({a})=>a as BufferAttribute),i].map(a=>({a,array:a.array,version:a.version}));
  return ()=>g.index===i&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
    Object.keys(g.attributes).sort().join(',')===keys&&refs.every(({k,a})=>g.attributes[k]===a)&&
    frozen.every(({a,version,array})=>a.version===version&&a.array===array);
 };
 const close=()=>{
  if(closed)return;closed=true;phase='stock';removeMatte();
  const old=seat;seat=undefined;
  old?.reset();old?.alt.dispose();old?.coat.dispose();
 };
 function install():Install|undefined{
  const q=owner(),o=q?.mesh;
  if(!q||!o||!(o.material instanceof ShaderMaterial)||!q.still()||
   !exact(o,o.geometry,o.material,s)||!q.same(o.geometry)||!originalChurchIndex(o.geometry))return;
  const stock=o.geometry,original=o.material,frag=forkVariants(q.generic,original);
  if(!frag)return;
  frag.marks.forEach(m=>m.dispose());
  const alt=ownedAlternate(stock,q.lane);
  if(!alt){frag.variant.dispose();return;}
  const a=keep(stock),b=keep(alt),v=original.vertexShader,f=original.fragmentShader,
    av=frag.variant.vertexShader,af=frag.variant.fragmentShader,w=o.matrixWorld.toArray();
  const stable=()=>!!a?.()&&!!b?.()&&original.vertexShader===v&&original.fragmentShader===f&&
    frag.variant.vertexShader===av&&frag.variant.fragmentShader===af&&o.matrixWorld.elements.every((n,i)=>n===w[i]);
  if(!stable()){alt.dispose();frag.variant.dispose();return;}
  return {q,stock,alt,original,coat:frag.variant,gain:frag.gain,stable,reset(){
   frag.gain.value=0;if(o.geometry===alt)o.geometry=stock;
  }};
 }
 const ownedUploads=(x:Install,shader:WebGLProgram)=>{
  const before=gl.getParameter(gl.COPY_READ_BUFFER_BINDING) as WebGLBuffer|null;
  try{
   for(const name of ['position','uv','owShellLane','index']){
    const index=name==='index',a=index?x.alt.index:x.alt.getAttribute(name);
    if(!(a instanceof BufferAttribute))return false;
    const loc=index?-1:gl.getAttribLocation(shader,name);
    const buffer=index?gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING):
      loc>=0?gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING):null;
    if(!buffer)return false;
    const expected=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
    gl.bindBuffer(gl.COPY_READ_BUFFER,buffer);
    if(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)!==expected.length)return false;
    const bytes=new Uint8Array(expected.length);
    gl.getBufferSubData(gl.COPY_READ_BUFFER,0,bytes);
    if(!bytes.every((c,i)=>c===expected[i]))return false;
   }
   return true;
  }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,before);}
 };
 const matrices=(x:Install)=>({P:c.projectionMatrix.toArray(),V:c.matrixWorldInverse.toArray(),M:x.q.mesh.matrixWorld.toArray()});
 function sameNativeStock(P:BufferAttribute,position:WebGLBuffer,E:BufferAttribute,ebo:WebGLBuffer){
  const prev=gl.getParameter(gl.COPY_READ_BUFFER_BINDING) as WebGLBuffer|null;
  try{
   for(const [a,buffer] of [[P,position],[E,ebo]] as const){
    const out=new Uint8Array(a.array.byteLength),expected=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);
    gl.bindBuffer(gl.COPY_READ_BUFFER,buffer);
    if(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)!==out.byteLength)return false;
    gl.getBufferSubData(gl.COPY_READ_BUFFER,0,out);
    if(!out.every((v,i)=>v===expected[i]))return false;
   }
   return true;
  }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,prev);}
 }
 function prepareMatte(u:Install){
  if(!matte||!matteGround?.()||consecutiveOldReady<3)return;
  matte.prepare(true,async identity=>{
   // Hold short of the actual draw until the authenticated original seat
   // has reached ordinary readiness; do not hold the Begin action itself.
   function atDispatch(){
    return seat===identity&&seat===u&&!closed&&!started&&isBoundPreviewDispatch(frame())&&
     !!matteGround?.()&&!!current(u);
   }
   if(!atDispatch())return;
   const [{fetchOptionalMatte},{buildBroadMattePayload}]=await Promise.all([
    import('../render/georgetown-matte/load-optional.ts'),import('../render/georgetown-matte/broad-composition.ts')]);
   if(!atDispatch())return;
   const root=new URL(import.meta.env.BASE_URL,location.href);
   const signal=AbortSignal.any([remote.signal,AbortSignal.timeout(4500)]);
   const pack=await fetchOptionalMatte(root,new URL(location.href),signal,atDispatch);
   if(!pack||!atDispatch())return;
   // current() is stricter on the protected stock path. During the verified
   // broad sort only, sortedPaint owns the synchronous x.alt substitution.
   const result=await buildBroadMattePayload({originalSchool:u.stock,alt:u.alt,lane:u.q.lane,pack,
    exactExistingBroadMaterial:u.coat,existingGain:u.gain,
    originalSeatCurrent:()=>seat===u&&!closed&&u.q.still()&&u.stable()&&
      (u.q.mesh.geometry===u.stock||sorting===u&&u.q.mesh.geometry===u.alt)&&u.q.mesh.material===u.original
   });
   if(!result)return;
   const dispose=()=>queueMicrotask(()=>{result.geometry.dispose();result.material.dispose();});
   if(!atDispatch()){dispose();return;}
   try{
    // Program creation and the Three r187 parallel-ready poll run outside a
    // visible frame and before the nonpainting draw binds B's separate VAO.
    const orphan=new Mesh(result.geometry,result.material);
    let id:number|undefined;
    try{
     const ready=await Promise.race([r.compileAsync(orphan,c,s).then(()=>true),
      new Promise<false>(ok=>{id=window.setTimeout(()=>ok(false),4500);})]);
     const tracked=r.properties.get(result.material)as {currentProgram?:{program?:WebGLProgram}};
     const linked=tracked.currentProgram?.program;
     if(ready&&linked&&atDispatch()&&result.current()&&gl.getProgramParameter(linked,gl.LINK_STATUS)){
      return {...result,linked,dispose};
     }
    }finally{if(id!==undefined)window.clearTimeout(id);}
   }catch{ /* Optional compile failures have no authority over the stock seat. */ }
   dispose();
  });
 }
 let sorting:Install|undefined;
 function witnessUnchangedDispatch(x:Install,draw:()=>void){
  const p=x.stock.index,base=r.renderBufferDirect,f=gl.drawElements,d=Object.getOwnPropertyDescriptor(gl,'drawElements');
  if(!p||!current(x)){draw();return false;}
  let yes=false,n=0,armed=false,observeMatte=false,bDraws=0,originalGlError=false,observation:Install['stockNative'],seenMatte:BroadNative|undefined;
  const candidate=matte?.prepared();
  let upload:Mesh|undefined,uploadMaterial:ShaderMaterial|undefined,carryInstalled=false,optionalUploadError=false;
  if(candidate&&candidate.current()&&x.native&&matteGround?.()){
   uploadMaterial=new ShaderMaterial({visible:false});
   upload=new Mesh(candidate.geometry,uploadMaterial);
   upload.frustumCulled=false;
  }else if(candidate){removeMatte();}

  const oldUpload=upload?gl.bufferData:undefined,uploadDescriptor=upload?Object.getOwnPropertyDescriptor(gl,'bufferData'):undefined;
  const submitted=upload?[] as BroadUpload[]:undefined;
  const lanes=upload&&candidate?new Map<unknown,BufferAttribute>(
   [...Object.values(candidate.geometry.attributes),candidate.geometry.index].flatMap(a=>
    a instanceof BufferAttribute?[[a.array,a]]:[])
  ):undefined;
  const observeUploads:typeof oldUpload=(...args:[target:number,payload:unknown,usage:number,srcOffset?:number,length?:number])=>{
   // The pinned r187 WebGLAttributes uses the three-argument bufferData
   // overload on first upload of each independent BufferAttribute.
   if(!oldUpload)return;
   const [target,payload,usage]=args,a=lanes?.get(payload);
   if(!a){Reflect.apply(oldUpload,gl,args);return;}
   // Keep any preexisting original error as part of the A verdict. Only
   // errors raised by this known B upload belong to the optional seat.
   if(gl.getError()!==gl.NO_ERROR){
    originalGlError=true;
    for(let i=0;i<8&&!gl.isContextLost();++i)if(gl.getError()===gl.NO_ERROR)break;
   }
   try{Reflect.apply(oldUpload,gl,args);}catch{optionalUploadError=true;return;}
   if(gl.getError()!==gl.NO_ERROR){
    optionalUploadError=true;
    for(let i=0;i<8&&!gl.isContextLost();++i)if(gl.getError()===gl.NO_ERROR)break;
    return;
   }
   if(args.length!==3||usage!==gl.STATIC_DRAW||
      (target!==gl.ARRAY_BUFFER&&target!==gl.ELEMENT_ARRAY_BUFFER))return;
   const binding=gl.getParameter(target===gl.ARRAY_BUFFER?gl.ARRAY_BUFFER_BINDING:gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
   if(binding)submitted?.push({target,array:a.array,version:a.version,buffer:binding});
  };
  const ext:typeof f=(...a)=>{
   if(observeMatte){
    // Let Three establish the real B program/VAO with its ordinary code,
    // but do not let this optional preflight write Dispatch color or depth.
    bDraws++;
    if(candidate&&x.native&&bDraws===1&&a[0]===gl.TRIANGLES&&a[1]===31977&&a[2]===gl.UNSIGNED_SHORT&&a[3]===0){
     const prop=r.properties.get(candidate.material)as {currentProgram?:{program?:WebGLProgram}};
     const program=prop.currentProgram?.program;
     if(program===candidate.linked){
      seenMatte=captureBroadNative(gl,candidate.geometry,program,x.native);
      if(seenMatte)boundNativeMatrices(gl,program,matrices(x));
     }
    }
    return;
   }
   if(armed){
    const program=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null;
    const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null;
    const ebo=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
    const property=r.properties.get(x.original)as {currentProgram?:{program?:WebGLProgram}};
    yes=false;
    if(program&&vao&&ebo&&property.currentProgram?.program===program&&gl.getProgramParameter(program,gl.LINK_STATUS)&&
       gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null&&
       a.join()===('4,'+p.count+',5123,0')){
     const slot=gl.getAttribLocation(program,'position');
     const position=slot<0?null:gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
     const old=x.stockNative;
     if(position&&gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_ENABLED)&&
        gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_SIZE)===3&&gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_TYPE)===gl.FLOAT&&
        gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===12&&!gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)&&
        gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===0&&gl.getVertexAttribOffset(slot,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0&&
        (!old||old.program===program&&old.vao===vao&&old.ebo===ebo&&old.position===position)){
      try{
       boundNativeMatrices(gl,program,matrices(x));
       if(!old){
        // Validate exactly the first completed original owner's Position/E
        // data. Later observations verify unchanged identity + lane versions.
        const P=x.stock.getAttribute('position');
        if(!(P instanceof BufferAttribute)||!sameNativeStock(P,position,p,ebo))throw Error('native old owner did not match');
       }
       observation={program,vao,ebo,position};yes=true;
      }catch{yes=false;}
     }
    }
    n++;
   }
   f.apply(gl,a);
  };
  const direct:typeof base=function(camera,world,geometry,material,o,group){
    const target=o===x.q.mesh&&geometry===x.stock&&material===x.original&&camera===c&&world===s&&!group;
    armed=target;
    try{base.apply(r,[camera,world,geometry,material,o,group]);}finally{armed=false;}
    if(carryInstalled&&!optionalUploadError&&candidate&&target&&bDraws===0&&gl.drawElements===ext){
     // Observe the original draw's error separately. A failed optional bind
     // cannot undo the old Church/broad eligibility or its readiness count.
     originalGlError=gl.getError()!==gl.NO_ERROR||originalGlError;
     if(originalGlError||gl.isContextLost())return;
     observeMatte=true;
     try{base.apply(r,[camera,world,candidate.geometry,candidate.material,o,group]);}catch{seenMatte=undefined;}
     finally{
      observeMatte=false;
      if(gl.getError()!==gl.NO_ERROR){
       seenMatte=undefined;
       // Only newly raised optional errors after the clear A verdict.
       for(let i=0;i<8&&!gl.isContextLost();++i)if(gl.getError()===gl.NO_ERROR)break;
      }
     }
    }
  };
  try{
   if(upload){
    try{
     Object.defineProperty(gl,'bufferData',{configurable:true,writable:true,value:observeUploads});
     s.add(upload);carryInstalled=true;
    }catch{removeMatte();}
   }
   r.renderBufferDirect=direct;Object.defineProperty(gl,'drawElements',{configurable:true,writable:true,value:ext});
   draw();
   const ok=yes&&n===1&&!originalGlError&&!!observation&&current(x)&&r.renderBufferDirect===direct&&gl.drawElements===ext&&gl.getError()===gl.NO_ERROR;
   if(ok&&!x.stockNative)x.stockNative=observation;
   if(carryInstalled&&candidate){
    const verified=ok&&!optionalUploadError&&bDraws===1&&seenMatte&&submitted&&
     gl.bufferData===observeUploads&&exactBroadUploads(gl,seenMatte,submitted);
    if(verified)candidate.native=seenMatte;
    if(!matte?.witness(known=>!!verified&&known===candidate&&candidate.current()&&!!matteGround?.()))removeMatte();
   }
   return ok;
  }finally{
   try{
    if(oldUpload&&gl.bufferData===observeUploads){
     if(uploadDescriptor)Object.defineProperty(gl,'bufferData',uploadDescriptor);
     else Reflect.deleteProperty(gl,'bufferData');
    }
   }finally{
    try{
     if(r.renderBufferDirect===direct)r.renderBufferDirect=base;
    }finally{
     try{if(gl.drawElements===ext){if(d)Object.defineProperty(gl,'drawElements',d);else Reflect.deleteProperty(gl,'drawElements');}}
     finally{
      try{if(upload?.parent===s)s.remove(upload);}finally{uploadMaterial?.dispose();}
     }
    }
   }
  }
 }
 function sortedPaint(x:Install,old:()=>void,level:0|1):'good'|'stock'|'defer'|'failed'{
  if(!current(x))return 'failed';
  const o=x.q.mesh,base=r.renderBufferDirect,p=x.stock.index;
  if(!p)return 'failed';
  if(level===1&&matte&&matte.phase()==='elected'&&!matteGround?.())removeMatte();
  const candidate=level===1?matte?.active():undefined;
  let ownerCalls=0,native=0,hit=false,armed=false,proofFailed=false,enteredStockRender=false;
  let visitB:{check:()=>boolean;wrote:()=>void}|undefined;
  let attemptsB=0,bForwarded=false,bUncertain=false;
  const f=gl.drawElements,d=Object.getOwnPropertyDescriptor(gl,'drawElements');
  const actual:typeof f=(...a)=>{
   if(visitB){
    // Do not count a rejected proposal as a scene submission. A verified
    // compound draw remains the same one authoritative sorted Q writer.
    attemptsB++;
    const pin=candidate?.native;
    if(attemptsB!==1||!pin||!visitB.check()||a[0]!==gl.TRIANGLES||a[1]!==31977||a[2]!==gl.UNSIGNED_SHORT||a[3]!==0||
       gl.getParameter(gl.CURRENT_PROGRAM)!==pin.program||gl.getParameter(gl.VERTEX_ARRAY_BINDING)!==pin.vao||
       gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)!==pin.ebo||x.gain.value!==1)return;
    const carrier=pin.lanes[pin.lanes.length-1];
    if(gl.getVertexAttrib(carrier.slot,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)!==carrier.buffer)return;
    visitB.wrote();bForwarded=true;
    f.apply(gl,a);
    native++;hit=true;
    return;
   }
   if(armed){
    if(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null){proofFailed=true;return;}
    try{
    const shader=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null,
      vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null,
      ebo=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
    const prop=r.properties.get(x.coat)as {currentProgram?:{program?:WebGLProgram}};
    if(shader&&vao&&ebo&&prop.currentProgram?.program===shader&&a.join()===('4,'+p.count+',5123,0')){
     if(level===0){
      const loc=gl.getUniformLocation(shader,'peiEnvelopeLook'),slot=gl.getAttribLocation(shader,'owShellLane');
      const carrier=slot<0?null:gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
      hit=!!loc&&!!carrier&&!!gl.getProgramParameter(shader,gl.LINK_STATUS)&&gl.getUniform(shader,loc)===0&&
       gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_ENABLED)&&gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_SIZE)===4&&
       gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_TYPE)===gl.FLOAT&&gl.getVertexAttrib(slot,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===16;
      if(hit&&carrier){
       boundNativeMatrices(gl,shader,matrices(x));
       hit=ownedUploads(x,shader);
      }
      if(hit&&carrier){
       x.native={program:shader,vao,ebo,carrier,slot};
      }
     }else{
      hit=!!x.native&&x.native.program===shader&&x.native.vao===vao&&x.native.ebo===ebo&&
       gl.getVertexAttrib(x.native.slot,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)===x.native.carrier;
     }
    }
    }catch{hit=false;}
    // Veto this one proposed submission, not Three's render call stack.
    // The original renderer first finishes normally; this then gets a clean
    // full stock redraw outside the wrapper if anything was suppressed.
    if(!hit){proofFailed=true;return;}
    native++;
   }
   f.apply(gl,a);
  };
  const direct:typeof base=function(camera,world,geometry,material,object,group){
   if(object!==o){base.call(r,camera,world,geometry,material,object,group);return;}
   if(r.getRenderTarget()!==null||gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null){
    base.call(r,camera,world,geometry,material,object,group);return;
   }
   ownerCalls++;
   if(camera!==c||world!==s||geometry!==x.alt||material!==x.original||group||
    o.geometry!==x.alt||o.material!==x.original){base.call(r,camera,world,geometry,material,object,group);return;}
   const callA=()=>{
    armed=true;try{base.call(r,camera,world,geometry,x.coat,object,group);}finally{armed=false;}
   };
   if(!candidate?.native||!candidate.current()||ownerCalls!==1||matte?.phase()!=='elected'){callA();return;}
   const items=r.renderLists.get(s,0);
   let sole=false,ambiguous=false;
   for(const row of items.opaque){
    if(row.object!==o)continue;
    if(sole||row.geometry!==x.alt||row.material!==x.original||row.group){ambiguous=true;break;}
    sole=true;
   }
   if(!sole||ambiguous||items.transmissive.some(v=>v.object===o)||items.transparent.some(v=>v.object===o)){
    removeMatte();callA();return;
   }
   const healthy=()=>!gl.isContextLost()&&sorting===x&&o.geometry===x.alt&&o.material===x.original&&
    r.renderBufferDirect===direct&&gl.drawElements===actual&&r.getRenderTarget()===null&&
    gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null;
   const outcome=broadMatteDraw(cb=>{
    visitB=cb;attemptsB=0;
    try{base.call(r,camera,world,candidate.geometry,candidate.material,object,group);}
    finally{visitB=undefined;}
    return attemptsB===1&&native===1&&hit;
   },healthy,()=>{
    if(seat!==x||!x.stable()||!x.q.still()||r.renderLists.get(s,0)!==items){
     bUncertain=true;return;
    }
    callA();
   },removeMatte);
   if(outcome==='unavailable'||outcome==='retired')bUncertain=true;
  };
  try{
   o.geometry=x.alt;x.gain.value=level;sorting=x;
   r.renderBufferDirect=direct;Object.defineProperty(gl,'drawElements',{configurable:true,writable:true,value:actual});
   enteredStockRender=true;old();
   if(bUncertain||bForwarded&&(!x.stable()||r.renderBufferDirect!==direct||gl.drawElements!==actual)){
    removeMatte();return 'defer';
   }
   if(proofFailed||r.renderBufferDirect!==direct||gl.drawElements!==actual||!x.stable())return 'failed';
   if(!ownerCalls)return 'stock';
   return ownerCalls===1&&native===1&&hit&&(level===1||gl.getError()===gl.NO_ERROR)?'good':'failed';
  }catch(err){
   if(bForwarded){removeMatte();return 'defer';}
   if(enteredStockRender)throw err;
   return 'failed';
  }
  finally{
   if(r.renderBufferDirect===direct)r.renderBufferDirect=base;
   if(gl.drawElements===actual){if(d)Object.defineProperty(gl,'drawElements',d);else Reflect.deleteProperty(gl,'drawElements');}
   if(sorting===x)sorting=undefined;
   x.reset();
  }
 }
 return {
  begin(trusted:boolean){
   const a=frame();
   // A dedicated preview click which has gone stale stays in Dispatch.
   // Normal Begin takes the separate immediate stock path in the caller.
   if(!seat||!mayAcceptPreviewStart(a,trusted,phase==='ready'&&consecutiveOldReady>=3)||!current(seat)){
    removeMatte();
    consecutiveOldReady=0;
    return false;
   }
   if(!matte?.begin(!!matteGround?.()))removeMatte();
   started=true;
   return true;
  },
  paint(draw:()=>void){
   const a=frame();
   if(closed||a.site!=='georgetown-low'){if(!closed)close();draw();return;}
   if(a.mode==='dispatch'&&!started){
    if(!seat&&canProvePreviewWarm(a)&&raster())seat=install();
    if(seat&&phase!=='ready'){
      const proposed=sortedPaint(seat,draw,0);
      // This unmodified original native draw provides the visible Dispatch
      // frame and verifies its actual signed old q before Ready.
      const original=witnessUnchangedDispatch(seat,draw);
      if(proposed==='good'&&original){warm++;phase='ready';consecutiveOldReady=1;}else close();
      return;
    }
    if(seat&&phase==='ready'&&isBoundPreviewDispatch(a)&&current(seat)){
     // Keep proving the unchanged signed local owner through the actual
     // stock draw. Higher LOD streaming elsewhere can come and go.
     if(witnessUnchangedDispatch(seat,draw)){
      consecutiveOldReady=Math.min(65536,consecutiveOldReady+1);prepareMatte(seat);
     }else{consecutiveOldReady=0;removeMatte();}
     return;
    }
    draw();consecutiveOldReady=0;
    return;
   }
   if(!started||!seat||a.mode!=='flight'||a.view!==0||a.sim!=='flying'||!Number.isFinite(a.agl)||a.agl<35||a.agl>165||!a.peers){
    close();draw();return;
   }
   // sortedPaint immediately checks the same current seat and physical
   // raster before changing anything. Keep that one check, not two.
   const result=sortedPaint(seat,draw,1);
   if(result==='good'){phase='painted';strokes++;return;}
   if(result==='stock'||result==='defer')return;
   close();draw();
  },
  status(){return Object.freeze({phase,ready:phase==='ready'&&consecutiveOldReady>=3,oldReadyFrames:consecutiveOldReady,strokes,warm,started});},close
 };
}
