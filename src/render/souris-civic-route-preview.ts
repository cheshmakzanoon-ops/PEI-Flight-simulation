import {supportsOpaqueCoverage} from './opaque-coverage-alpha.ts';
import {Group,Mesh,type Material,type Object3D,type PerspectiveCamera,type Scene,type WebGLRenderer,type Texture} from 'three';
import {issueSourisFront,makeSourisCivicFront,readSourisCivicPlate,SOURIS_CIVIC_FRONT as S,type FrontOwner} from './souris-civic-front.ts';
type Token=Parameters<typeof issueSourisFront>[2];
type Owner=NonNullable<Awaited<ReturnType<typeof issueSourisFront>>>;
type Paint=NonNullable<ReturnType<typeof makeSourisCivicFront>>;
type Source=Readonly<{mesh:FrontOwner;token:Token}>;
export const SOURIS_CIVIC_ROUTE='souris-waterfront-pass';
export const SOURIS_CIVIC_TOKEN='sourisCivicFrontPreview';
/** User-initiated one-route choice. Stage the same original query for
 * every ordinary source subsystem; duplicate or foreign mixes are stock. */
export function sourisCivicFrontOption(search:string){
 const no={asked:false,stockSearch:search};
 if(!search.startsWith('?'))return no;
 const parts=search.slice(1).split('&'),site='departure='+SOURIS_CIVIC_ROUTE;
 const count=(what:string)=>parts.filter(k=>k===what).length;
 if(count(SOURIS_CIVIC_TOKEN)!==1||count(site)!==1||count('diagnostics')>1||
   parts.some(k=>k!==SOURIS_CIVIC_TOKEN&&k!==site&&k!=='diagnostics'))return no;
 return {asked:true,stockSearch:'?'+parts.filter(k=>k!==SOURIS_CIVIC_TOKEN).join('&')};
}
type Frame=Readonly<{site:string;mode:string;view:number;altitudeM:number;state:string}>;
type Lease=Readonly<{source:Source;owner:Owner;paint:Paint;plate:Texture}>;
type NativeProgram={program:WebGLProgram;isReady?:()=>boolean};
type Board=Readonly<{program:WebGLProgram;vao:WebGLVertexArrayObject;ebo:WebGLBuffer;lanes:readonly (readonly unknown[])[]}>;
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const lanesEqual=(a:readonly (readonly unknown[])[],b:readonly (readonly unknown[])[])=>a.length===b.length&&a.every((r,i)=>same(r,b[i]));
function nativeLanes(gl:WebGL2RenderingContext,p:WebGLProgram){
 const out:(readonly unknown[])[]=[];
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){
  const a=gl.getActiveAttrib(p,i);if(!a)return [];
  const k=gl.getAttribLocation(p,a.name);if(k<0&&a.name==='gl_VertexID')continue;
  if(k<0||!gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_ENABLED))return [];
  const b=gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);if(!gl.isBuffer(b))return [];
  out.push([a.name,b,gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_SIZE),gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_TYPE),
   gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_STRIDE),gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED),
   gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_INTEGER),gl.getVertexAttrib(k,gl.VERTEX_ATTRIB_ARRAY_DIVISOR),
   gl.getVertexAttribOffset(k,gl.VERTEX_ATTRIB_ARRAY_POINTER)]);
 }
 return out.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
}
/** No assumption that captured QA seals product release. This helper owns only
 * the alternate material for a previously authenticated lent wall. */
export class SourisCivicRoutePreview {
 constructor(base:string,renderer:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,
  source:()=>Promise<Source|undefined>,current:(s:Source)=>boolean){
  this.base=base;this.renderer=renderer;this.scene=scene;this.camera=camera;this.source=source;this.current=current;
 }
 readonly base:string;
 readonly renderer:WebGLRenderer;
 readonly scene:Scene;
 readonly camera:PerspectiveCamera;
 readonly source:()=>Promise<Source|undefined>;
 readonly current:(s:Source)=>boolean;
 #lease?:Lease;
 #request?:AbortController;
 #phase:'idle'|'waiting'|'ready'|'stock'='idle';
 #gl?:WebGL2RenderingContext;
 #stock?:Board;
 #prepared?:{program:NativeProgram;start:number;profile:readonly unknown[]};
 #privateTex?:WebGLTexture;
 #armed=false;
 #ids=new WeakMap<object,number>(); #id=0;
 #last?:Readonly<{alt:number;oldIndex:number;vao:number;plate:number;args:readonly number[]}>;
 get phase(){return this.#phase;}
 #tag(v:object|undefined){
  if(!v)return 0;
  let k=this.#ids.get(v);if(k)return k;k=++this.#id;this.#ids.set(v,k);return k;
 }
 nativeLegend(){
  return {stock:this.#tag(this.#stock?.program),prelinked:this.#tag(this.#prepared?.program.program),
   stockEBO:this.#tag(this.#stock?.ebo),stockVAO:this.#tag(this.#stock?.vao),plate:this.#tag(this.#privateTex),last:this.#last??null};
 }
 #screen(){
  const {renderer:r,scene:s,camera:c}=this,gl=r.getContext();
  if(typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext)||gl.isContextLost()||
     r.getRenderTarget()!==null||s.overrideMaterial||r.xr.isPresenting||r.getPixelRatio()!==1||r.shadowMap.enabled||
     r.clippingPlanes.length||r.localClippingEnabled||!r.capabilities.logarithmicDepthBuffer||c.reversedDepth||
     c.fov!==53||c.zoom!==1||c.aspect!==1080/700)return false;
  const b=r.domElement.getBoundingClientRect(),a=gl.getContextAttributes();
  return b.left===0&&b.top===0&&b.width===1080&&b.height===700&&window.innerWidth===1080&&window.innerHeight===700&&devicePixelRatio===1&&
   a?.alpha===true&&a.antialias===true&&a.depth===true&&supportsOpaqueCoverage(gl)&&gl.drawingBufferWidth===1080&&gl.drawingBufferHeight===700&&
   gl.getParameter(gl.SAMPLES)===4&&gl.getParameter(gl.DEPTH_BITS)===24&&same(Array.from(gl.getParameter(gl.VIEWPORT)),[0,0,1080,700])&&
   gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null&&
   [gl.RED_BITS,gl.GREEN_BITS,gl.BLUE_BITS,gl.ALPHA_BITS].every(k=>gl.getParameter(k)===8);
 }
 prime(f:Frame){
  if(this.#phase!=='idle'||f.site!==SOURIS_CIVIC_ROUTE||f.mode!=='dispatch'||f.view!==0)return;
  if(!this.#screen()){this.close();return;}
  const controller=new AbortController();this.#request=controller;this.#phase='waiting';
  let loose:Texture|undefined;
  const permit=()=>this.#request===controller&&!controller.signal.aborted&&this.#screen();
  void (async()=>{
   const source=await this.source();if(!source||!permit()||!this.current(source))return;
   const owner=await issueSourisFront(source.mesh,this.scene,source.token,controller.signal);
   if(!owner||!permit()||!this.current(source))return;
   loose=await readSourisCivicPlate(this.base,controller.signal);
   if(!loose||!permit()||!owner.isLive()||!this.current(source))return;
   const paint=makeSourisCivicFront(owner.material,loose);if(!paint)return;
   this.#lease={source,owner,paint,plate:loose};loose=undefined;
  })().catch(()=>{}).finally(()=>{
   loose?.dispose();
   if(this.#request===controller){this.#request=undefined;if(this.#phase==='waiting'&&!this.#lease)this.#phase='stock';}
  });
 }
 #program(m:Material){
  return (this.renderer.properties.get(m) as {currentProgram?:NativeProgram}).currentProgram;
 }
 #profile(){
  const {renderer:r,scene:s,camera:c}=this,lights:Object3D[]=[];
  s.traverseVisible(o=>{if('isLight'in o&&o.isLight===true&&o.layers.test(c.layers))lights.push(o);});
  return [r.getContext(),r.toneMapping,r.toneMappingExposure,r.outputColorSpace,r.clippingPlanes,r.clippingPlanes.length,
   r.shadowMap.enabled,r.shadowMap.type,r.localClippingEnabled,r.capabilities.logarithmicDepthBuffer,s.fog,s.environment,s.environmentIntensity,
   s.background,s.backgroundBlurriness,c.reversedDepth,c.layers.mask,...lights.flatMap(o=>[o,o.castShadow,o.layers.mask])];
 }
 #live(){
  const l=this.#lease;
  return !!l&&this.#screen()&&l.owner.isLive()&&this.current(l.source);
 }
 close(){
  this.#request?.abort();this.#request=undefined;
  this.#lease?.paint.release();this.#lease=undefined;
  this.#phase='stock';this.#last=undefined;this.#stock=undefined;this.#prepared=undefined;this.#armed=false;this.#privateTex=undefined;
 }
 /** Observe the real unchanged dispatch submission. The first observation
  * initiates compile only; a later actual original draw unlocks ready. */
 board(paintWorld:()=>void){
  const l=this.#lease,{renderer:r,scene:s,camera:c}=this,gl=r.getContext();
  if(!l||!(gl instanceof WebGL2RenderingContext)||!this.#live()){if(l)this.close();paintWorld();return;}
  const old=r.renderBufferDirect,native=gl.drawElements,desc=Object.getOwnPropertyDescriptor(gl,'drawElements');
  let inside=false,visits=0,actual:Board|undefined,failed=false;
  const slot:typeof native=(...q)=>{
   if(inside){
    const raw={program:gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram,vao:gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject,
     ebo:gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer};
    if(actual||!same(q,[4,34203,5123,0])||!raw.program||this.#program(l.owner.material)?.program!==raw.program||
       !gl.getProgramParameter(raw.program,gl.LINK_STATUS)||!gl.isVertexArray(raw.vao)||!gl.isBuffer(raw.ebo)||
       gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||!gl.isEnabled(gl.DEPTH_TEST)||!gl.getParameter(gl.DEPTH_WRITEMASK))failed=true;
    const result=native.apply(gl,q);
    const lanes=!failed?nativeLanes(gl,raw.program):[];
    if(!failed&&same(lanes.map(x=>x[0]),['color','facadeStyle','normal','position','topFlag','townWallFit','uv'])&&gl.getError()===gl.NO_ERROR)actual={...raw,lanes};else failed=true;
    return result;
   }
   return native.apply(gl,q);
  };
  const tap:typeof old=(...q)=>{
   if(q[4]!==l.owner.owner)return old.apply(r,q);
   if(++visits!==1||q[0]!==c||q[1]!==s||q[2]!==l.owner.geometry||q[3]!==l.owner.material||q[5]!==null){
    failed=true;return old.apply(r,q);
   }
   inside=true;try{return old.apply(r,q);}finally{inside=false;}
  };
  try{r.renderBufferDirect=tap;gl.drawElements=slot;paintWorld();}
  finally{
   if(r.renderBufferDirect===tap)r.renderBufferDirect=old;else failed=true;
   if(gl.drawElements===slot){if(desc)Object.defineProperty(gl,'drawElements',desc);else Reflect.deleteProperty(gl,'drawElements');}
   else failed=true;
  }
  if(failed||!actual||visits!==1||!this.#live()){this.close();return;}
  this.#gl=gl;
  if(!this.#prepared){
   try{
    const probe=new Group(),m=new Mesh(l.owner.geometry,l.paint.material);
    m.receiveShadow=l.owner.owner.receiveShadow;m.layers.mask=l.owner.owner.layers.mask;probe.add(m);
    const profile=this.#profile(),set=r.compile(probe,c,s),program=this.#program(l.paint.material);
    probe.remove(m);
    if(set.size!==1||!set.has(l.paint.material)||!program||program.program===actual.program){this.close();return;}
    r.initTexture(l.plate);
    const t=(r.properties.get(l.plate)as {__webglTexture?:WebGLTexture}).__webglTexture;
    if(!t||!gl.isTexture(t)||gl.getError()!==gl.NO_ERROR){this.close();return;}
    this.#privateTex=t;this.#prepared={program,profile,start:performance.now()};this.#stock=actual;
   }catch{this.close();}
   return;
  }
  const ready=this.#prepared;
  if(!same(this.#profile(),ready.profile)||this.#program(l.paint.material)!==ready.program||
     !this.#stock||this.#stock.program!==actual.program||this.#stock.vao!==actual.vao||this.#stock.ebo!==actual.ebo||!lanesEqual(this.#stock.lanes,actual.lanes)){
   this.close();return;
  }
  if(ready.program.isReady?.()&&gl.isProgram(ready.program.program)&&gl.getProgramParameter(ready.program.program,gl.LINK_STATUS))
   this.#phase='ready';
  else if(performance.now()-ready.start>2500)this.close();
 }
 arm(trusted:boolean){
  const p=this.#prepared,g=this.#gl;
  this.#armed=trusted&&this.#phase==='ready'&&this.#live()&&!!p&&!!g&&g===this.renderer.getContext()&&
   same(this.#profile(),p.profile)&&!!this.#lease&&this.#program(this.#lease.paint.material)===p.program&&
   !!this.#stock&&this.#program(this.#lease.owner.material)?.program===this.#stock.program&&
   g.isProgram(p.program.program)&&g.getProgramParameter(p.program.program,g.LINK_STATUS)===true&&!!this.#privateTex&&g.isTexture(this.#privateTex);
  if(!this.#armed)this.close();
  return this.#armed;
 }
 draw(f:Frame,paintWorld:()=>void){
  this.#last=undefined;
  const l=this.#lease,p=this.#prepared,receiver=this.#stock,gl=this.#gl,{renderer:r,scene:s,camera:c}=this;
  if(!this.#armed||!l||!p||!receiver||!gl||!this.#privateTex||f.site!==SOURIS_CIVIC_ROUTE||f.mode!=='flight'||f.view!==0||f.state!=='flying'||
     !Number.isFinite(f.altitudeM)||f.altitudeM<24||f.altitudeM>112||!this.#live()||!same(this.#profile(),p.profile)){
   if(this.#armed)this.close();
   paintWorld();return false;
  }
  const x=c.position.x-(S.world[0]+(S.face[0]+S.face[6])*.5);
  const z=c.position.z-(S.world[2]+(S.face[2]+S.face[8])*.5);
  if(x*x+z*z>500*500||-.2827227955*x+.9592016581*z<=0){paintWorld();return false;}
  const old=r.renderBufferDirect,{owner:{owner,material,geometry},paint}=l;
  const original=gl.drawElements,desc=Object.getOwnPropertyDescriptor(gl,'drawElements');
  let visits=0,submissions=0,unsafe=false,inside=false;
  const refusal={};
  const native:typeof original=(...q)=>{
   if(!inside)return original.apply(gl,q);
   const program=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
   if(submissions||!same(q,[4,34203,5123,0])||!program||program!==p.program.program||
      !gl.isVertexArray(gl.getParameter(gl.VERTEX_ARRAY_BINDING))||
      gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||
      gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)!==receiver.ebo||!lanesEqual(receiver.lanes,nativeLanes(gl,program))||
      !gl.isEnabled(gl.DEPTH_TEST)||!gl.getParameter(gl.DEPTH_WRITEMASK)||gl.getError()!==gl.NO_ERROR)throw refusal;
   const tex=gl.getUniformLocation(program,'sourisCivicPlate'),gain=gl.getUniformLocation(program,'sourisCivicFrontGain');
   if(!tex||!gain||gl.getUniform(program,gain)!==1)throw refusal;
   const prior=gl.getParameter(gl.ACTIVE_TEXTURE);
   try{gl.activeTexture(gl.TEXTURE0+gl.getUniform(program,tex));
    if(gl.getParameter(gl.TEXTURE_BINDING_2D)!==this.#privateTex)throw refusal;
   }finally{gl.activeTexture(prior);}
   const result=original.apply(gl,q);if(gl.getError()!==gl.NO_ERROR)throw refusal;submissions++;
   this.#last={alt:this.#tag(program),oldIndex:this.#tag(receiver.ebo),vao:this.#tag(gl.getParameter(gl.VERTEX_ARRAY_BINDING)),
    plate:this.#tag(this.#privateTex),args:q};return result;
  };
  const use:typeof old=(...q)=>{
   if(q[4]!==owner)return old.apply(r,q);
   if(++visits!==1||q[0]!==c||q[1]!==s||q[2]!==geometry||q[3]!==material||q[5]!==null||!this.#live()){
    unsafe=true;return old.apply(r,q);
   }
   q[3]=paint.material;
   inside=true;
   try{return old.apply(r,q);}
   catch(e){
    if(e!==refusal)throw e;
    unsafe=true;inside=false;q[3]=material;
    return old.apply(r,q);
   }finally{inside=false;}
  };
  try{paint.gain.value=1;paint.material.uniformsNeedUpdate=true;r.renderBufferDirect=use;gl.drawElements=native;paintWorld();}
  finally{
   if(r.renderBufferDirect===use)r.renderBufferDirect=old;else unsafe=true;
   if(gl.drawElements===native){if(desc)Object.defineProperty(gl,'drawElements',desc);else Reflect.deleteProperty(gl,'drawElements');}else unsafe=true;
   paint.gain.value=0;
   if(unsafe||visits!==1||submissions!==1)this.close();
  }
  return visits===1&&submissions===1&&!unsafe;
 }
}
