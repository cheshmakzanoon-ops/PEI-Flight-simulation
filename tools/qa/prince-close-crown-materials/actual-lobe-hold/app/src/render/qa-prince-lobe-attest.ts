import * as T from 'three';
import {insist} from './qa-prince-current-lobe.ts';
const W=1200,H=760;
type Phase='stock'|'marker'|'lobe';
type Marker={mode:number;plane:number;reverse:number;stop:number;slots:Int32Array};
type Native={p:WebGLProgram;vao:WebGLVertexArrayObject;lanes:WebGLBuffer[];names:string[]};
const eq=(a:unknown[],b:unknown[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
let proof:{url:string;sha:string;bytes:number}|undefined;
const digest='bd199a74d29527714e0b214cb66cc95a544992380abc9df1645300ba2680403a';
Object.assign(window,{__princeLobeAtlasProof:(url:string,bytes:number,sha:string)=>{
 const u=new URL(url);
 if(!proof&&u.origin===location.origin&&u.pathname==='/art/canopy.webp'&&!u.search&&!u.hash&&bytes===142788&&sha===digest)
  proof={url,bytes,sha};
 return !!proof&&proof.url===url;
}});
export function haveAtlas(t:T.Texture){
 const v=t.image as HTMLImageElement;
 return !!proof&&v.currentSrc===proof.url&&t.colorSpace===T.SRGBColorSpace&&t.flipY&&!t.premultiplyAlpha&&t.mapping===T.UVMapping&&t.generateMipmaps&&t.anisotropy===2&&t.wrapS===T.ClampToEdgeWrapping&&t.wrapT===T.ClampToEdgeWrapping&&t.minFilter===T.LinearMipmapLinearFilter&&t.magFilter===T.LinearFilter;
}
const texHandle=(r:T.WebGLRenderer,t:T.Texture)=>(r.properties.get(t) as {__webglTexture?:WebGLTexture}).__webglTexture;
export function currentRaster(r:T.WebGLRenderer,gl:WebGL2RenderingContext){
 return !gl.isContextLost()&&r.getContext()===gl&&!r.xr.isPresenting&&!r.xr.enabled&&r.getRenderTarget()===null&&r.getPixelRatio()===1&&
  gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&
  gl.getParameter(gl.SAMPLES)===4&&gl.drawingBufferWidth===W&&gl.drawingBufferHeight===H&&!gl.isEnabled(gl.SCISSOR_TEST)&&
  eq(Array.from(gl.getParameter(gl.VIEWPORT)),[0,0,W,H])&&r.outputColorSpace===T.SRGBColorSpace&&r.toneMapping===T.ACESFilmicToneMapping&&r.toneMappingExposure===1;
}
const chartInputs=Object.freeze({format:T.RGFormat,type:T.UnsignedByteType});
export function uploadExactChart(r:T.WebGLRenderer,gl:WebGL2RenderingContext,bytes:Uint8Array){
 insist(bytes.length===W*H*2&&currentRaster(r,gl),'wrong chart field/viewport');
 const t=new T.DataTexture(bytes,W,H,chartInputs.format,chartInputs.type);
 t.internalFormat='RG8';t.name='Exact current frame Prince lobe QA';t.generateMipmaps=false;t.minFilter=t.magFilter=T.NearestFilter;t.flipY=false;
 t.colorSpace=T.NoColorSpace;t.unpackAlignment=1;t.needsUpdate=true;
 const keys=['texStorage2D','texSubImage2D'] as const, prior=keys.map(k=>[k,Object.getOwnPropertyDescriptor(gl,k),gl[k]] as const);
 const q=gl as unknown as Record<typeof keys[number],(...a:unknown[])=>void>;
 let allocation=0,payload=0,tex:WebGLTexture|undefined;
 try{
  for(const [k,,original]of prior)q[k]=(...args)=>{
   const b=gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture;
   if(k==='texStorage2D'&&eq(args.slice(0,5),[gl.TEXTURE_2D,1,gl.RG8,W,H])){
    insist(b&&allocation===0,'wrong current chart storage');tex=b;allocation++;
   }
   if(k==='texSubImage2D'&&eq(args.slice(0,8),[gl.TEXTURE_2D,0,0,0,W,H,gl.RG,gl.UNSIGNED_BYTE])){
    const p=args[8];insist(allocation===1&&payload===0&&b===tex&&p instanceof Uint8Array&&p.length===bytes.length&&p.every((a,i)=>a===bytes[i]),'current physical chart U8 upload changed');
    payload++;
   }
   Reflect.apply(original,gl,args);
  };
  r.initTexture(t);
  insist(allocation===1&&payload===1&&tex===texHandle(r,t)&&gl.getError()===gl.NO_ERROR,'missing actual verified chart upload');
  return t;
 }catch(e){t.dispose();throw e;}
 finally{for(const [k,d]of prior)if(d)Object.defineProperty(gl,k,d);else Reflect.deleteProperty(gl,k);}
}
export function attestNative(r:T.WebGLRenderer,gl:WebGL2RenderingContext,
 g:T.InstancedBufferGeometry,tex:T.Texture,total:number){
 const core=gl.drawElementsInstanced,desc=Object.getOwnPropertyDescriptor(gl,'drawElementsInstanced');
 const rasterMemo:Record<string,string>={};
 let old:Native|undefined,marker:Native|undefined,candidate:Native|undefined,shadow:Native|undefined,seen=0;
 const trace:unknown[]=[];
 const textureAt=(p:WebGLProgram,name:string,t:T.Texture)=>{
  const loc=gl.getUniformLocation(p,name);insist(loc,'missing actual old texture location '+name);
  const n=gl.getUniform(p,loc),current=gl.getParameter(gl.ACTIVE_TEXTURE);
  insist(Number.isInteger(n)&&n>=0&&n<gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),'bad native sampler unit');
  gl.activeTexture(gl.TEXTURE0+n);
  try{const b=gl.getParameter(gl.TEXTURE_BINDING_2D);insist(b&&b===texHandle(r,t)&&gl.isTexture(b)&&!gl.getParameter(gl.SAMPLER_BINDING),'foreign native texture/sampler '+name);}
  finally{gl.activeTexture(current);}
 };
 function token(args:number[],phase:Phase,role:'crown'|'shadow',name:string,cOpt?:{tex:T.DataTexture;on:number;slots:Int32Array},mOpt?:Marker){
  insist(eq(args,[gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0,total])&&currentRaster(r,gl),'changed true owned primitive or viewport '+name);
  const p=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null,vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null,
    e=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
  insist(p&&gl.isProgram(p)&&gl.getProgramParameter(p,gl.LINK_STATUS),'no real linked current program '+name);
  insist(vao&&gl.isVertexArray(vao)&&e&&gl.isBuffer(e),'no actual VAO/element buffer '+name);
  const attrs: {name:string;location:number;size:number;type:number}[]=[];
  for(let j=0;j<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);j++){
   const k=gl.getActiveAttrib(p,j);insist(k,'unqueryable live attribute');
   attrs.push({name:k.name,location:gl.getAttribLocation(p,k.name),size:k.size,type:k.type});
  }
  const names=attrs.map(k=>k.name);
  const raster=JSON.stringify([gl.isEnabled(gl.BLEND),gl.isEnabled(gl.CULL_FACE),gl.isEnabled(gl.DEPTH_TEST),gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE),
   gl.getParameter(gl.DEPTH_WRITEMASK),gl.getParameter(gl.DEPTH_FUNC),gl.getParameter(gl.BLEND_SRC_RGB),gl.getParameter(gl.BLEND_DST_RGB),
   gl.getParameter(gl.BLEND_SRC_ALPHA),gl.getParameter(gl.BLEND_DST_ALPHA),...Array.from(gl.getParameter(gl.COLOR_WRITEMASK))]);
  if(rasterMemo[role])insist(rasterMemo[role]===raster,'changed actual original depth or alpha raster state '+name+':'+role);
  else rasterMemo[role]=raster;
  const active=attrs.filter(a=>a.location>=0).map(a=>a.name).sort(),builtins=attrs.filter(a=>a.location<0),
    expected=role==='crown'&&phase!=='stock'?1:0;
  const fields=role==='crown'?['position','shape','stem','uv']:['hedgeGround','position','shape','stem','uv'];
  insist(eq(active,fields)&&builtins.length===expected&&builtins.every(k=>k.name==='gl_InstanceID'&&k.location===-1&&k.size===1&&k.type===gl.INT),
   'unexpected actual named linked ABI '+name+':'+JSON.stringify(attrs));
  const lanes=[e];const physical=[g.index!];
  for(const k of fields){
   const a=g.getAttribute(k),i=gl.getAttribLocation(p,k),b=gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
   insist(i>=0&&b&&gl.isBuffer(b)&&a.array instanceof Float32Array&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_ENABLED)&&
      gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===(k==='position'||k==='uv'?0:1)&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_TYPE)===gl.FLOAT&&
      gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_SIZE)===a.itemSize&&gl.getVertexAttribOffset(i,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0&&
      gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===a.itemSize*4&&!gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED),'wrong actual original lane '+name+':'+k);
   lanes.push(b);physical.push(a as T.BufferAttribute);
  }
  textureAt(p,'canopy',tex);
  const s=(gl.getAttachedShaders(p)??[]).map(x=>gl.getShaderSource(x)??'');
  insist(s.length===2&&s.every(x=>x.length>0),'missing real attached source '+name);
  const t={p,vao,lanes,names};
  if(role==='shadow'){
   insist(s.some(v=>v.includes('hedgeGround'))&&s.every(v=>!v.includes('peiLobe')), 'foreign assigned shade native shader '+name);
   if(shadow)insist(shadow.p===p&&shadow.vao===vao&&eq(shadow.lanes,lanes),'same role shadow moved '+name);
   else shadow=t;
  }else{
   if(!old){
    insist(phase==='stock'&&physical[0].array instanceof Uint16Array,'original not first sorted lane');
    const oldRead=gl.getParameter(gl.COPY_READ_BUFFER_BINDING) as WebGLBuffer|null;
    try{for(let i=0;i<lanes.length;i++){
     const a=physical[i],comm=a.array;
     const len=i===0||i===1||i===4?comm.byteLength:total*a.itemSize*4;
     gl.bindBuffer(gl.COPY_READ_BUFFER,lanes[i]);insist(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)===comm.byteLength,'wrong original VBO capacity');
     const b=new Uint8Array(len);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,b);
     const ref=new Uint8Array(comm.buffer,comm.byteOffset,len);insist(b.every((x,i)=>x===ref[i]),'original native buffers differ from intended live words');
    }}finally{gl.bindBuffer(gl.COPY_READ_BUFFER,oldRead)}
    old=t;
   }
   insist(eq(lanes,old.lanes),'candidate native original VBO pointers displaced '+name);
   if(phase==='stock')insist(old.p===p&&old.vao===vao&&s.every(x=>!x.includes('qaSubject')&&!x.includes('peiLobe')),'foreign original program or VAO '+name);
   if(phase==='marker'){
    insist(p!==old.p&&vao!==old.vao&&s.some(x=>x.includes('qaSubject'))&&s.every(x=>!x.includes('peiLobe')),'marked program not actual first native owner '+name);
    insist(mOpt,'missing literal current old-marker input');
    for(const [label,val]of Object.entries({qaMode:mOpt.mode,qaPlane:mOpt.plane,qaReverse:mOpt.reverse,qaStop:mOpt.stop})){
     const k=gl.getUniformLocation(p,label);insist(k&&gl.getUniform(p,k)===val,'wrong actual old endpoint program parameter '+label);
    }
    for(let i=0;i<13;i++){
     const k=gl.getUniformLocation(p,'qaSlots['+i+']');
     insist(k&&gl.getUniform(p,k)===mOpt.slots[i],'wrong native old ID slot '+i);
    }
    if(marker)insist(marker.p===p&&marker.vao===vao,'marker transitioned '+name);else marker=t;
   }
   if(phase==='lobe'){
    insist(cOpt&&p!==old.p&&vao!==old.vao&&s.some(x=>x.includes('peiLobeSupport')&&x.includes('ambient*=1.-.175'))&&s.some(x=>x.includes('peiLobeSlots[13]')),'native alternate lacks actual sealed active source '+name);
    if(candidate)insist(candidate.p===p&&candidate.vao===vao,'lobe transitioned '+name);else candidate=t;
    textureAt(p,'peiLobeChart',cOpt.tex);
    const on=gl.getUniformLocation(p,'peiLobeOn');insist(on&&gl.getUniform(p,on)===cOpt.on,'wrong native lobe phase');
    for(let i=0;i<13;i++){
      const q=gl.getUniformLocation(p,'peiLobeSlots['+i+']');insist(q&&gl.getUniform(p,q)===cOpt.slots[i],'wrong actual native ID mapping '+i);
    }
   }
  }
  insist(gl.getError()===gl.NO_ERROR,'native attestation error');
  trace.push({name,phase,role,attrs,indexedInstancing:args,originalLanePtrs:true,stockAtlas:true,stampedLiveChart:phase==='lobe'&&role==='crown'});
 }
 return {trace,run<T0>(name:string,phase:Phase,role:()=>''|'crown'|'shadow',doRender:()=>T0,cOpt?:{tex:T.DataTexture;on:number;slots:Int32Array},mOpt?:Marker){
  insist(gl.drawElementsInstanced===core,'foreign native draw hook');
  let cr=0,sh=0;
  gl.drawElementsInstanced=function(...args){
   const where=role();if(where){token(args,phase,where,name,cOpt,mOpt);}
   Reflect.apply(core,gl,args);
   if(where){insist(gl.getError()===gl.NO_ERROR,'native selected draw failed '+name);if(where==='shadow')sh++;else cr++;seen++;}
  };
  try{const v=doRender();insist(cr===1&&sh===1,'missing original native canopy/shadow '+name);return v;}
  finally{if(desc)Object.defineProperty(gl,'drawElementsInstanced',desc);else Reflect.deleteProperty(gl,'drawElementsInstanced');}
 },submitted:()=>seen};
}
