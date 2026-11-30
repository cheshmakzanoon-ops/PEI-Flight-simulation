/** Detached candidate for product QA, not deployed. Observe old and proposed
 * q through the renderer's ordinary sort boundary. No marked colors or
 * repeated ordinary per-frame rendering after prewarm. */
import {ACESFilmicToneMapping,BufferAttribute,BufferGeometry,Mesh,Object3D,PerspectiveCamera,REVISION,Scene,ShaderMaterial,SRGBColorSpace,WebGLRenderer} from 'three';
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
export function makeOrdinaryEnvelopeCandidate(r:WebGLRenderer,s:Scene,c:PerspectiveCamera,viewport:GeorgetownPreviewViewport,owner:()=>ReadyOwner|undefined,frame:()=>Actual){
 if(!GEORGETOWN_PREVIEW_VIEWPORTS.includes(viewport))return;
 const {width:W,height:H,dpr:D}=viewport;
 const g=r.getContext();
 if(!(g instanceof WebGL2RenderingContext))return;
 const gl=g;
 let seat:Install|undefined,phase:'waiting'|'ready'|'painted'|'stock'='waiting',started=false,closed=false;
 let strokes=0,warm=0,consecutiveOldReady=0;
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
  if(closed)return;closed=true;phase='stock';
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
 function witnessUnchangedDispatch(x:Install,draw:()=>void){
  const p=x.stock.index,base=r.renderBufferDirect,f=gl.drawElements,d=Object.getOwnPropertyDescriptor(gl,'drawElements');
  if(!p||!current(x)){draw();return false;}
  let yes=false,n=0,armed=false,observation:Install['stockNative'];
  const ext:typeof f=(...a)=>{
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
    armed=o===x.q.mesh&&geometry===x.stock&&material===x.original&&camera===c&&world===s&&!group;
    try{base.apply(r,[camera,world,geometry,material,o,group]);}finally{armed=false;}
  };
  try{
   r.renderBufferDirect=direct;Object.defineProperty(gl,'drawElements',{configurable:true,writable:true,value:ext});
   draw();
   const ok=yes&&n===1&&!!observation&&current(x)&&r.renderBufferDirect===direct&&gl.drawElements===ext&&gl.getError()===gl.NO_ERROR;
   if(ok&&!x.stockNative)x.stockNative=observation;
   return ok;
  }finally{
   if(r.renderBufferDirect===direct)r.renderBufferDirect=base;
   if(gl.drawElements===ext){if(d)Object.defineProperty(gl,'drawElements',d);else Reflect.deleteProperty(gl,'drawElements');}
  }
 }
 function sortedPaint(x:Install,old:()=>void,level:0|1):'good'|'stock'|'failed'{
  if(!current(x))return 'failed';
  const o=x.q.mesh,base=r.renderBufferDirect,p=x.stock.index;
  if(!p)return 'failed';
  let ownerCalls=0,native=0,hit=false,armed=false,proofFailed=false,enteredStockRender=false;
  const f=gl.drawElements,d=Object.getOwnPropertyDescriptor(gl,'drawElements');
  const actual:typeof f=(...a)=>{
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
   if(object!==o){base.apply(r,[camera,world,geometry,material,object,group]);return;}
   if(r.getRenderTarget()!==null||gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null){
    base.apply(r,[camera,world,geometry,material,object,group]);return;
   }
   ownerCalls++;
   if(camera!==c||world!==s||geometry!==x.alt||material!==x.original||group||
    o.geometry!==x.alt||o.material!==x.original){base.apply(r,[camera,world,geometry,material,object,group]);return;}
   armed=true;try{base.apply(r,[camera,world,geometry,x.coat,object,group]);}finally{armed=false;}
  };
  try{
   o.geometry=x.alt;x.gain.value=level;
   r.renderBufferDirect=direct;Object.defineProperty(gl,'drawElements',{configurable:true,writable:true,value:actual});
   enteredStockRender=true;old();
   if(proofFailed||r.renderBufferDirect!==direct||gl.drawElements!==actual||!x.stable())return 'failed';
   if(!ownerCalls)return 'stock';
   return ownerCalls===1&&native===1&&hit&&(level===1||gl.getError()===gl.NO_ERROR)?'good':'failed';
  }catch(err){if(enteredStockRender)throw err;return 'failed';}
  finally{
   if(r.renderBufferDirect===direct)r.renderBufferDirect=base;
   if(gl.drawElements===actual){if(d)Object.defineProperty(gl,'drawElements',d);else Reflect.deleteProperty(gl,'drawElements');}
   x.reset();
  }
 }
 return {
  begin(trusted:boolean){
   const a=frame();
   // A dedicated preview click which has gone stale stays in Dispatch.
   // Normal Begin takes the separate immediate stock path in the caller.
   if(!seat||!mayAcceptPreviewStart(a,trusted,phase==='ready'&&consecutiveOldReady>=3)||!current(seat)){
    consecutiveOldReady=0;
    return false;
   }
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
     if(witnessUnchangedDispatch(seat,draw))consecutiveOldReady=Math.min(65536,consecutiveOldReady+1);
     else consecutiveOldReady=0;
     return;
    }
    draw();consecutiveOldReady=0;
    return;
   }
   if(!started||!seat||a.mode!=='flight'||a.view!==0||a.sim!=='flying'||!Number.isFinite(a.agl)||a.agl<35||a.agl>165||!a.peers||!current(seat)){
    close();draw();return;
   }
   const result=sortedPaint(seat,draw,1);
   if(result==='good'){phase='painted';strokes++;return;}
   if(result==='stock')return;
   close();draw();
  },
  status(){return Object.freeze({phase,ready:phase==='ready'&&consecutiveOldReady>=3,oldReadyFrames:consecutiveOldReady,strokes,warm,started});},close
 };
}
