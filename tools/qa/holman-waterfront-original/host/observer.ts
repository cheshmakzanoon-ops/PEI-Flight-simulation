/** Standalone original-only waterfront wall diagnosis. No finish, geometry or concept model imported. */
import * as T from 'three';
import {HOLMAN as HLM} from './pinned.ts';
import {compatibleOriginalE,oldIndexCount} from './exact-index.ts';
const OLD={n:HLM.vertices,faces:[[HLM.subject.range[0],HLM.subject.range[1],1]],cuts:[[720,728],[900,908],[1080,1088]],
 wire:HLM.wire,stockShader:{vertexSHA256:HLM.shader.vertex,fragmentSHA256:HLM.shader.fragment},
 whole:Object.fromEntries(Object.entries(HLM.fullAttribute).map(([k,q])=>[k,q.whole]))};
import {supportsOpaqueCoverage} from '../render/opaque-coverage-alpha.ts';
import {forkLiveShaderUniforms} from '../render/live-shader-uniforms.ts';
type Mesh=T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
type Read=()=>{mesh:Mesh;wire:ArrayBuffer;current:()=>boolean;station:T.Group;wharf:T.Group}|undefined;
type Mode='original'|'neutral'|'roleA'|'roleB'|'restore';
type Frame={distance:number;priorDistance:number;time:number;priorTime:number;agl:number;neutral:boolean;trusted:boolean;view:'Chase'};
type Call={role:string;object:number;label:string;geometry:number;mat:number;supplied:number;link:number;vao:number;target:number;params:number[];
 native:boolean;coverage:boolean;depthWrite:boolean;depthTest:boolean;blend:boolean;blendRGB:number[];state:number[];rowGroup:number|null;proof?:unknown;safeBox?:number[]};
type Take={png:string;rgba:Uint8Array;alpha:Uint8Array;calls:Call[];fbo:readonly number[]};
const W=1200,H=760;
function require(x:unknown,s:string):asserts x{if(!x)throw Error('Holman original: '+s);}
const same=(a:ArrayLike<unknown>,b:ArrayLike<unknown>)=>{
 if(a.length!==b.length)return false;
 for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))return false;
 return true;
};
const b64=(a:Uint8Array)=>{let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(s);};
const typed=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const hash=async(a:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(a))),v=>v.toString(16).padStart(2,'0')).join('');
const rgba=(gl:WebGL2RenderingContext,r:T.WebGLRenderer)=>{
 const a=new Uint8Array(4*W*H),top=new Uint8Array(a.length),al=new Uint8Array(W*H);
 gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);
 require(gl.getError()===gl.NO_ERROR,'actual rgba readback failed');
 for(let j=0;j<H;j++)top.set(a.subarray((H-1-j)*4*W,(H-j)*4*W),j*4*W);
 for(let x=0;x<al.length;x++)al[x]=top[x*4+3];
 const png=r.domElement.toDataURL('image/png');
 return {png,rgba:top,alpha:al};
};
function cameraReversed(c:T.PerspectiveCamera){return c.reversedDepth;}
function patch(s:string,a:string,b:string){require(s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a),'changed source marker anchor');return s.replace(a,b);}
function marker(m:T.ShaderMaterial,mode:{value:number}){
 const q=forkLiveShaderUniforms(m,{holmanOldMode:mode});
 const blocks:{a:number;b:number;id:number}[]=[];
 for(const [a,b,id]of OLD.faces){
  const r=blocks.at(-1);
  if(r?.b===a&&id===r.id)r.b=b;
  else blocks.push({a,b,id});
 }
 const fragment=blocks.map(({a,b,id})=>'if(gl_VertexID>='+a+'&&gl_VertexID<'+b+')holmanOldHouse='+id+';').join('\n');
 const V='void main(){townWall=townWallFit*.01;vec4 p=modelMatrix*vec4(position,1.);';
 q.vertexShader=patch(m.vertexShader,V,'\nflat out int holmanOldHouse;\n'+V+'holmanOldHouse=0;'+fragment);
 q.fragmentShader=patch(m.fragmentShader,' void main(){',
  '\nflat in int holmanOldHouse;uniform int holmanOldMode;\n void main(){');
 const Out=' #include <colorspace_fragment>';
 q.fragmentShader=patch(q.fragmentShader,Out,Out+
  '\nif(holmanOldHouse>0&&holmanOldMode>0&&roof<.5&&facade<.5){\n'+
  ' int code=holmanOldMode==1?holmanOldHouse:(holmanOldHouse^7);\n'+
  ' gl_FragColor.rgb=mix(vec3(11.,19.,117.),vec3(248.,244.,143.),vec3(float(code&1),float((code>>1)&1),float((code>>2)&1)))/255.;\n}\n');
 return q;
}
function shape(m:Mesh){
 const g=m.geometry;
 require(compatibleOriginalE(g.index)&&!g.indirect&&g.groups.length===0&&g.drawRange.start===0&&g.drawRange.count===Infinity&&
  Object.keys(g.morphAttributes).length===0&&Object.keys(g.attributes).length===7,'unexpected original draw layout');
 return Object.entries(OLD.whole).map(([name,sha])=>{
  const a=g.getAttribute(name),spec=HLM.fullAttribute[name as keyof typeof HLM.fullAttribute],
   N=name==='facadeStyle'?Uint8Array:name==='townWallFit'?Int16Array:Float32Array,item=spec.item;
  require(a instanceof T.BufferAttribute&&a.array instanceof N&&!a.normalized&&a.count===OLD.n&&a.itemSize===item&&a.version===spec.version,'original layout '+name);
  return {name,sha,a,ptr:a.array,version:a.version,item};
 });
}
type Plant=T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
type NativeSeed={crown:Plant;shadow:Plant};
export class HolmanOld{
 state='cold'; fault?:string;
 readonly frames:Record<number,unknown>={};
 readonly partial:Record<number,Record<string,unknown>>={};
 private pair?:Awaited<ReturnType<typeof prepare>>;
 private archivePending=0;
 get pending(){return this.archivePending;}
 private ids=new WeakMap<object,number>();
 private next=1;
 private serial(o:object|null){if(!o)return 0;let a=this.ids.get(o);if(!a){a=this.next++;this.ids.set(o,a);}return a;}
 constructor(readonly r:T.WebGLRenderer,readonly gl:WebGL2RenderingContext,readonly scene:T.Scene,readonly camera:T.PerspectiveCamera,
  readonly seed:NativeSeed,readonly aircraft:T.Object3D,readonly read:Read){}
 refuse(e:unknown){this.fail(e);}
 private fail(e:unknown){this.fault??=e instanceof Error?e.message:String(e);this.state='held';}
 private raster(){
  const {gl,r,camera:c}=this,b=r.domElement.getBoundingClientRect();
  return b.x===0&&b.y===0&&b.width===W&&b.height===H&&innerWidth===W&&innerHeight===H&&
   r.domElement.clientWidth===W&&r.domElement.clientHeight===H&&r.domElement.width===W&&r.domElement.height===H&& r.getContext()===gl&&!gl.isContextLost()&&!r.xr.isPresenting&&r.getRenderTarget()===null&&this.scene.overrideMaterial===null&&
   gl.getContextAttributes()?.alpha===true&&supportsOpaqueCoverage(gl)&&
   r.capabilities.logarithmicDepthBuffer&&!r.capabilities.reversedDepthBuffer&&!cameraReversed(c)&&
   r.getPixelRatio()===1&&r.outputColorSpace===T.SRGBColorSpace&&r.toneMapping===T.ACESFilmicToneMapping&&r.toneMappingExposure===1&&
   c.aspect===W/H&&c.layers.mask===1&&!c.parent&&!r.localClippingEnabled&&!r.clippingPlanes.length&&
   gl.getParameter(gl.SAMPLES)===4&&gl.getParameter(gl.DEPTH_BITS)===24&&
   [gl.RED_BITS,gl.GREEN_BITS,gl.BLUE_BITS,gl.ALPHA_BITS].every(x=>gl.getParameter(x)===8)&&
   gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null&&
   gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)===null&&gl.getParameter(gl.READ_BUFFER)===gl.BACK&&
   !gl.isEnabled(gl.SCISSOR_TEST)&&same(gl.getParameter(gl.VIEWPORT),[0,0,W,H])&&
   devicePixelRatio===1&&gl.drawingBufferWidth===W&&gl.drawingBufferHeight===H&&c.fov===53&&c.zoom===1&&c.near===.08&&c.far===350000;
 }
 async poll(){
  if(this.state!=='cold')return;
  const p=this.read();if(!p)return;
  this.state='checking';
  try{
   require(this.raster(),'physical raster not qualified');
   this.pair=await prepare(p,this.scene);
   require(this.pair.current(),'original owner changed before first flight');
   this.state='ready';
  }catch(e){this.fail(e);}
 }
 record(paint:()=>void,cut:number,flight:Frame,hud:readonly number[][]){
  if(this.state==='held'){paint();return;}
  const q=this.pair;
  const window=OLD.cuts.find(v=>v[0]===cut);
  if(this.state!=='ready'||!q||!window||flight.distance>=window[1]||flight.distance<cut||flight.priorDistance>=cut||
   ![flight.distance,flight.priorDistance,flight.time,flight.priorTime,flight.agl].every(Number.isFinite)||flight.agl<34||
   flight.priorTime>=flight.time||!flight.neutral||!flight.trusted||flight.view!=='Chase'){this.fail('invalid first genuine stock observation');paint();return;}
  const P=this.camera.projectionMatrix.toArray(),V=this.camera.matrixWorldInverse.toArray();
  const {geometry:g}=q.mesh;
  const nativeCount=this.seed.crown.geometry instanceof T.InstancedBufferGeometry?this.seed.crown.geometry.instanceCount:Infinity;
  const originalCrown=this.seed.crown,originalShade=this.seed.shadow;
  const cm=originalCrown.material,sm=originalShade.material,ct=cm.uniforms.canopy?.value;
  require(ct instanceof T.Texture&&ct===sm.uniforms.canopy?.value&&ct.image?.width>0&&ct.image?.height>0&&
   ct.colorSpace===T.SRGBColorSpace&&ct.generateMipmaps&&ct.flipY&&ct.anisotropy===2,'ordinary plant atlas not loaded');
  const sources=[cm.vertexShader,cm.fragmentShader,sm.vertexShader,sm.fragmentShader],
   textureState=[ct.source,ct.source.data,ct.version,ct.source.version,ct.minFilter,ct.magFilter,ct.wrapS,ct.wrapT,ct.anisotropy];
  const shared=originalCrown.geometry===originalShade.geometry;
  const co=originalCrown.geometry;
  const rows=['stem','shape','hedgeGround'].map(n=>[n,co.getAttribute(n)] as const);
  const stemBytes=rows.map(([name,a])=>{
   require(a instanceof T.BufferAttribute&&a.array instanceof Float32Array,'missing exact forest row '+name);
   return {name,words:Uint8Array.from(typed(a.array).subarray(0,nativeCount*a.itemSize*4)),item:a.itemSize,version:a.version,
    a,storage:a.array};
  });
  require(shared&&Number.isInteger(nativeCount)&&nativeCount>0&&nativeCount<=45000&&stemBytes.length===3,'unsafe forest sample scope');
  const snapshots:Partial<Record<Mode,Take>>={};
  // Original owner and native old coowner control batch are fixed before all comparisons.
  const live=()=>q.current()&&this.raster()&&this.seed.crown===originalCrown&&this.seed.shadow===originalShade&&
   originalCrown.geometry===co&&originalShade.geometry===co&&originalCrown.material===cm&&originalShade.material===sm&&
   cm.uniforms.canopy.value===ct&&sm.uniforms.canopy.value===ct&&
   same(sources,[cm.vertexShader,cm.fragmentShader,sm.vertexShader,sm.fragmentShader])&&
   same(textureState,[ct.source,ct.source.data,ct.version,ct.source.version,ct.minFilter,ct.magFilter,ct.wrapS,ct.wrapT,ct.anisotropy])&&co instanceof T.InstancedBufferGeometry&&co.instanceCount===nativeCount&&
   stemBytes.every(({name,a,storage,version})=>co.getAttribute(name)===a&&a.array===storage&&a.version===version)&&
   same(P,this.camera.projectionMatrix.elements)&&same(V,this.camera.matrixWorldInverse.elements);
  let complete=false;
  try{
   for(const name of ['original','neutral','roleA','roleB'] as const){
    require(live(),'pre-paint owner changed');
    const calls=this.run(paint,q,name,nativeCount);
    require(live(),'post-paint owner changed');
    snapshots[name]={...rgba(this.gl,this.r),calls,fbo:[W,H,4,24,8]};
    require(snapshots[name]!.alpha.every(x=>x===255),'original alpha not opaque');
    if(name!=='original')require(compatible(snapshots.original!.calls,calls,name),'non-target old native draw changed');
   }
   require(same(snapshots.original!.rgba,snapshots.neutral!.rgba),'neutral old terminal marker not inert');
   require(same(snapshots.original!.alpha,snapshots.roleA!.alpha)&&same(snapshots.original!.alpha,snapshots.roleB!.alpha),'marker altered canvas alpha');
   complete=true;
  }catch(e){this.fail(e);}
  finally{
   try{
    require(live(),'stock restore owner not current');
    const calls=this.run(paint,q,'restore',nativeCount);
    snapshots.restore={...rgba(this.gl,this.r),calls,fbo:[W,H,4,24,8]};
    if(snapshots.original)require(same(snapshots.original.rgba,snapshots.restore.rgba)&&compatible(snapshots.original.calls,calls,'restore'),'original raw restore mismatch');
   }catch(e){this.fail(e);try{paint();}catch{/* Capture nothing foreign. */}}
   const meta={flight,hud,P,V,actualQModel:q.mesh.matrixWorld.toArray(),resolvedAge:'data from real immutable advancing paint',nativeForestCount:nativeCount,
    routeScope:'old-only, still normal station and wharf',
    coowners:{station:q.station.id,wharf:q.wharf.id,authenticIndices:oldIndexCount},oldSceneShape:g.uuid};
   this.partial[cut]={...meta,phases:Object.fromEntries(Object.entries(snapshots).map(([k,p])=>[k,{png:p.png,calls:p.calls,fbo:p.fbo}]))};
   this.archivePending++;
   void Promise.all([
    Promise.all(Object.entries(snapshots).map(async([k,s])=>[k,{png:s.png,calls:s.calls,fbo:s.fbo,
     rgbaSha256:await hash(s.rgba),alphaSha256:await hash(s.alpha)}])),
    Promise.all(stemBytes.map(async({name,item,version,words})=>[name,{type:'Float32',item,version,sha:await hash(words),bytes:words.length,base64:b64(words)}])),
   ]).then(([phases,liveRows])=>{
    const data={...meta,phases:Object.fromEntries(phases),forest:Object.fromEntries(liveRows),completed:complete&&this.state==='ready'};
    this.partial[cut]=data;
    if(data.completed)this.frames[cut]=data;
   }).catch(e=>{this.fail(e);this.partial[cut].completed=false;}).finally(()=>{this.archivePending--;});
  }
 }
 private run(paint:()=>void,q:Awaited<ReturnType<typeof prepare>>,mode:Mode,count:number){
  const {r,gl,scene,camera}=this,{mesh,mode:gain,draft}=q,stock=mesh.material,moving=mode!=='original'&&mode!=='restore';
  const d=r.renderBufferDirect,a=gl.drawArrays,e=gl.drawElements,ai=gl.drawArraysInstanced,ei=gl.drawElementsInstanced;
  const which=(goal:T.Object3D)=>{
   if(goal===mesh)return 'held-wall';
   if(goal===this.seed.crown)return 'canopy';
   if(goal===this.seed.shadow)return 'shadow';
   for(let p:T.Object3D|null=goal;p;p=p.parent){
    if(p===this.aircraft)return 'airframe';
    if(p===q.station)return 'station';
    if(p===q.wharf)return 'wharf';
   }
   return 'peer';
  };
  let tag:{name:string;obj:T.Object3D;g:T.BufferGeometry;base:T.Material;actual:T.Material;group:number|null}|undefined;
  const events:Call[]=[];
  const send=(call:number,p:number[],f:()=>void)=>{
   const a=tag;
   require(a,'unassigned GL draw');
   const {g,actual,base}=a,program=gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram|null,
    vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject|null,fbo=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) as WebGLFramebuffer|null;
   const link=(r.properties.get(actual) as {currentProgram?:{program?:WebGLProgram}}).currentProgram?.program;
   require(program&&vao&&p.every(Number.isFinite),'unlinked original draw');
   require(fbo===null,'unknown native offscreen draw in original world');
   const blend=gl.isEnabled(gl.BLEND);
   const blendRGB=blend?[gl.BLEND_EQUATION_RGB,gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB].map(k=>gl.getParameter(k)):[];
   const mixed=blend&&!same(blendRGB,[gl.FUNC_ADD,gl.ONE,gl.ZERO]);
   const rgbMask=(gl.getParameter(gl.COLOR_WRITEMASK)as boolean[]).slice(0,3);
   const baseState=[gl.DEPTH_FUNC,gl.FRONT_FACE].map(k=>gl.getParameter(k));
   const state=[...baseState,...rgbMask.map(Number),gl.isEnabled(gl.CULL_FACE)?gl.getParameter(gl.CULL_FACE_MODE):-1,
    ...(gl.isEnabled(gl.POLYGON_OFFSET_FILL)?[gl.getParameter(gl.POLYGON_OFFSET_FACTOR),gl.getParameter(gl.POLYGON_OFFSET_UNITS)]:[])];
   require(!mixed||!rgbMask.some(Boolean)||a.name==='shadow'||a.name==='airframe'||a.name==='station'||a.name==='wharf','unregistered old RGB blending owner: '+a.obj.name);
   const o:Call={role:a.name,label:a.obj.name,object:a.obj.id,geometry:g.id,mat:this.serial(base),supplied:this.serial(actual),link:this.serial(program),vao:this.serial(vao),target:this.serial(fbo),
    params:[call,...p],native:program===link,coverage:gl.isEnabled(gl.SAMPLE_ALPHA_TO_COVERAGE),depthWrite:gl.getParameter(gl.DEPTH_WRITEMASK)===true,
    depthTest:gl.isEnabled(gl.DEPTH_TEST),blend,blendRGB,state,rowGroup:a.group};
   // Full transformed box for any original blended airframe, station, or wharf surface.
   if(['airframe','station','wharf'].includes(a.name)&&mixed&&rgbMask.some(Boolean)){
    if(!g.boundingBox)g.computeBoundingBox();
    require(g.boundingBox&&!g.boundingBox.isEmpty(),'unknown blended airframe bound');
    const box=g.boundingBox.clone().applyMatrix4(a.obj.matrixWorld);
    o.safeBox=[...box.min.toArray(),...box.max.toArray()];
    require(o.safeBox.every(Number.isFinite),'nonfinite original airframe bound');
   }
   if(a.name==='held-wall'){
    require(o.native&&fbo===null&&a.group===null&&o.depthWrite&&o.depthTest&&!o.blend&&same(p,[gl.TRIANGLES,oldIndexCount,gl.UNSIGNED_INT,0])&&call===1,'original exact station-and-wharf stock draw');
    const markerMode=gl.getUniformLocation(program,'holmanOldMode');
    require(moving?(markerMode&&gl.getUniform(program,markerMode)===gain.value):markerMode===null,'actual linked wall mode');
    const proof=nativeWall(gl,program,vao,g,x=>this.serial(x));
    const f32=(a:number[])=>Array.from(Float32Array.from(a)).map(x=>x===0?0:x);
    const norm=(a:number[])=>a.map(x=>x===0?0:x);
    require(same(norm(proof.P),f32(camera.projectionMatrix.toArray()))&&same(norm(proof.V),f32(camera.matrixWorldInverse.toArray()))&&
     same(norm(proof.M),f32(mesh.matrixWorld.toArray())),'native matrices not this advancing old frame');
    o.proof={...proof,oldMode:markerMode?gain.value:null};
   }
   if(a.name==='canopy'||a.name==='shadow'){
    require(call===3&&same(p,[gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0,count])&&o.native&&fbo===null&&o.depthTest&&
     (a.name==='canopy'?o.coverage&&o.depthWrite:!o.coverage&&!o.depthWrite&&o.blend),'wrong actual original canopy/shadow draw');
    require(actual instanceof T.ShaderMaterial&&base===actual&&actual.uniforms.canopy?.value instanceof T.Texture,'wrong native plant material');
    const atlas=actual.uniforms.canopy.value as T.Texture;
    const expected=(r.properties.get(atlas) as {__webglTexture?:WebGLTexture}).__webglTexture;
    require(expected,'original plant atlas not native resident');
    o.proof=nativePlants(gl,program,g,count,a.name,expected,x=>this.serial(x));
   }
   f();events.push(o);
  };
  const arrays:typeof a=(m,s,n)=>send(0,[m,s,n],()=>a.call(gl,m,s,n));
  const elements:typeof e=(m,n,t,s)=>send(1,[m,n,t,s],()=>e.call(gl,m,n,t,s));
  const instA:typeof ai=(m,s,n,i)=>send(2,[m,s,n,i],()=>ai.call(gl,m,s,n,i));
  const instE:typeof ei=(m,n,t,s,i)=>send(3,[m,n,t,s,i],()=>ei.call(gl,m,n,t,s,i));
  const direct:typeof d=(...a)=>{
   const [ca,sc,g,b,o,group]=a;const name=which(o);
   require(!(o as {isBatchedMesh?:boolean}).isBatchedMesh,'unregistered old multdraw batch');
   if(name==='held-wall')require(ca===camera&&sc===scene&&g===mesh.geometry&&b===stock&&!group&&q.current(),'foreign marker request');
   const actual=name==='held-wall'&&moving?draft:b,prior=tag;
   tag={name,obj:o,g,base:b,actual,group:group?(group as unknown as {start:number}).start:null};
   try{a[3]=actual;d.apply(r,a);}finally{tag=prior;}
  };
  try{
   r.renderBufferDirect=direct;gl.drawArrays=arrays;gl.drawElements=elements;gl.drawArraysInstanced=instA;gl.drawElementsInstanced=instE;
   gain.value=mode==='roleA'?1:mode==='roleB'?2:0;
   require(gl.getError()===gl.NO_ERROR,'old context already has a real GL error');
   paint();
   require(gl.getError()===gl.NO_ERROR,'real GL error during original or opposed diagnostic draw');
   require(r.info.autoReset&&r.info.render.calls===events.length,'native GL draw accounting differs from same rendered queue');
   for(const [name,n]of [['held-wall',1],['canopy',1],['shadow',1]] as const)require(events.filter(r=>r.role===name).length===n,'missing/duplicate real '+name);
   require(events.some(v=>v.role==='airframe')&&events.some(v=>v.role==='shadow')&&r.renderBufferDirect===direct&&gl.drawArrays===arrays&&
    gl.drawElements===elements&&gl.drawArraysInstanced===instA&&gl.drawElementsInstanced===instE,'native coowner/hook order changed');
   return events;
  }finally{
   gain.value=0;
   if(r.renderBufferDirect===direct)r.renderBufferDirect=d;
   if(gl.drawArrays===arrays)gl.drawArrays=a;if(gl.drawElements===elements)gl.drawElements=e;
   if(gl.drawArraysInstanced===instA)gl.drawArraysInstanced=ai;if(gl.drawElementsInstanced===instE)gl.drawElementsInstanced=ei;
  }
 }
}
const uniformMat=(gl:WebGL2RenderingContext,p:WebGLProgram,s:string)=>{
 const lane=gl.getUniformLocation(p,s);require(lane,'missing actual matrix '+s);
 const n=Array.from(gl.getUniform(p,lane) as Float32Array);
 require(n.length===16&&n.every(Number.isFinite),'invalid exact linked matrix');return n;
};
function nativeWall(gl:WebGL2RenderingContext,p:WebGLProgram,vao:WebGLVertexArrayObject,g:T.BufferGeometry,id:(b:object)=>number){
 const seen=new Set<WebGLBuffer>();
 const before=gl.getParameter(gl.COPY_READ_BUFFER_BINDING);
 const lanes:Record<string,unknown>={};
 try{
  for(const k of Object.keys(OLD.whole)){
   const a=g.getAttribute(k),i=gl.getAttribLocation(p,k),bytes=typed(a.array);
   require(i>=0,'missing actual scoped geometry attr '+k);
   const b=gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null,
    type=k==='facadeStyle'?gl.UNSIGNED_BYTE:k==='townWallFit'?gl.SHORT:gl.FLOAT,stride=a.itemSize*a.array.BYTES_PER_ELEMENT;
   require(b&&!seen.has(b)&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_ENABLED)&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_TYPE)===type&&
    gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_SIZE)===a.itemSize&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_INTEGER)===false&&
    gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===stride&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)===false&&
    gl.getVertexAttribOffset(i,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===0,'actual scoped GL ABI '+k);
   gl.bindBuffer(gl.COPY_READ_BUFFER,b);
   require(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)===bytes.length,'wrong old native VBO byte range');
   const read=new Uint8Array(bytes.length);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,read);require(same(read,bytes),'wrong old GL attribute bytes '+k);
   seen.add(b);lanes[k]={gl:type,stride,buffer:id(b),arrayBytes:bytes.length};
  }
  const e=g.index,b=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
  require(e&&compatibleOriginalE(e)&&b&&!seen.has(b),'exact existing native co-owner index');
  gl.bindBuffer(gl.COPY_READ_BUFFER,b);
  require(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)===oldIndexCount*4,'wrong co-owner native index size');
  const words=new Uint32Array(oldIndexCount);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,words);
  require(same(words,e.array),'actual old whitelist element omission differs');
  lanes.index={buffer:id(b),arrayBytes:words.byteLength,type:gl.UNSIGNED_INT,count:oldIndexCount};
 }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,before);}
 const mats={P:uniformMat(gl,p,'projectionMatrix'),V:uniformMat(gl,p,'viewMatrix'),M:uniformMat(gl,p,'modelMatrix')};
 const attached=gl.getAttachedShaders(p);
 require(attached?.length===2,'stock/marker shaders missing');
 return {vao:id(vao),linkedSources:attached.map(s=>gl.getShaderSource(s)),lanes,...mats};
}
function nativePlants(gl:WebGL2RenderingContext,p:WebGLProgram,g:T.BufferGeometry,count:number,role:'canopy'|'shadow',
 expected:WebGLTexture,id:(b:object)=>number){
 const keep=gl.getParameter(gl.COPY_READ_BUFFER_BINDING),active=gl.getParameter(gl.ACTIVE_TEXTURE);
 const out:Record<string,unknown>={},seen=new Set<object>();
 try{
  const tex=gl.getUniformLocation(p,'canopy');
  require(tex,'native canopy sampler uniform absent');
  const unit=gl.getUniform(p,tex);
  require(Number.isInteger(unit)&&unit>=0&&unit<gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),'wrong native canopy unit');
  gl.activeTexture(gl.TEXTURE0+unit);
  require(gl.getParameter(gl.TEXTURE_BINDING_2D)===expected&&gl.getParameter(gl.SAMPLER_BINDING)===null&&
   gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER)===gl.LINEAR&&
   gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER)===gl.LINEAR_MIPMAP_LINEAR&&
   [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].every(n=>gl.getTexParameter(gl.TEXTURE_2D,n)===gl.CLAMP_TO_EDGE),'wrong native original canopy texture/filter');
  out.atlas={id:id(expected),unit,mag:gl.LINEAR,min:gl.LINEAR_MIPMAP_LINEAR,sampler:null};
  const names=['position','uv','stem','shape',...(role==='shadow'?['hedgeGround']:[])];
  for(const k of names){
   const i=gl.getAttribLocation(p,k),a=g.getAttribute(k),instance=k!=='position'&&k!=='uv';
   require(a instanceof T.BufferAttribute&&a.array instanceof Float32Array&&i>=0&&(!instance||a instanceof T.InstancedBufferAttribute)&&
    gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_DIVISOR)===(instance?1:0)&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_ENABLED)===true&&
    gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_TYPE)===gl.FLOAT&&gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_SIZE)===a.itemSize&&
    gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_STRIDE)===a.itemSize*4&&!gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_INTEGER)&&
    !gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)&&gl.getVertexAttribOffset(i,gl.VERTEX_ATTRIB_ARRAY_POINTER)===0,'plant native lane '+k);
   const b=gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
   const n=instance?count:4;
   require(b&&!seen.has(b)&&n<=a.count,'native plant prefix');
   const dst=new Uint8Array(n*a.itemSize*4);
   gl.bindBuffer(gl.COPY_READ_BUFFER,b);require(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)===a.array.byteLength,'native plant size');
   gl.getBufferSubData(gl.COPY_READ_BUFFER,0,dst);
   require(same(dst,typed(a.array).subarray(0,dst.length)),'wrong actual plant prefix '+k);
   out[k]={buffer:id(b),versions:a.version,activeBytes:dst.length};
   seen.add(b);
  }
  const index=g.index,e=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
  require(index&&index.array instanceof Uint16Array&&index.count===6&&e&&!seen.has(e),'native plant index lane');
  gl.bindBuffer(gl.COPY_READ_BUFFER,e);
  require(gl.getBufferParameter(gl.COPY_READ_BUFFER,gl.BUFFER_SIZE)===12,'native plant index size');
  const hit=new Uint16Array(6);gl.getBufferSubData(gl.COPY_READ_BUFFER,0,hit);
  require(same(hit,[0,2,1,2,3,1])&&same(hit,index.array),'native plant index words');out.index={buffer:id(e),bytes:12};
  const sources=gl.getAttachedShaders(p);
  require(sources?.length===2,'native original plant linked stages missing');
  out.linkedSources=sources.map(s=>gl.getShaderSource(s));
  out.P=uniformMat(gl,p,'projectionMatrix');out.V=uniformMat(gl,p,'viewMatrix');
 }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,keep);gl.activeTexture(active);}
 return out;
}
function compatible(old:readonly Call[],newer:readonly Call[],mode:Mode){
 return old.length===newer.length&&old.every((v,i)=>{
  const q=newer[i];
  return v.role===q.role&&v.label===q.label&&v.object===q.object&&v.geometry===q.geometry&&v.mat===q.mat&&v.target===q.target&&same(v.params,q.params)&&
   v.coverage===q.coverage&&v.depthWrite===q.depthWrite&&v.depthTest===q.depthTest&&v.blend===q.blend&&
   same(v.blendRGB,q.blendRGB)&&same(v.state,q.state)&&same(v.safeBox??[],q.safeBox??[])&&v.rowGroup===q.rowGroup&&v.native===q.native&&
   (v.role==='held-wall'&&mode!=='restore'?q.link!==v.link&&q.supplied!==v.supplied:q.link===v.link&&q.vao===v.vao&&q.supplied===v.supplied)&&
   ((v.role!=='canopy'&&v.role!=='shadow')||JSON.stringify(v.proof)===JSON.stringify(q.proof));
 });
}
function q32Model(p:number[]){return same(Float32Array.from(p),Float32Array.from(HLM.model));}
async function prepare(x:NonNullable<ReturnType<Read>>,scene:T.Scene){
 const {mesh,station,wharf}=x,g=mesh.geometry,m=mesh.material,vs=m.vertexShader,fs=m.fragmentShader,V=m.version,a=shape(mesh);
 const ix=g.index,raw=ix?.array,iv=ix?.version,pinned=q32Model(mesh.matrixWorld.toArray());
 require(x.current()&&pinned&&station!==wharf&&station.parent===scene&&wharf.parent===scene&&mesh.parent===scene&&m instanceof T.ShaderMaterial&&m.vertexColors&&m.depthTest&&m.depthWrite&&!m.transparent&&!m.wireframe&&
  m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&m.customProgramCacheKey===T.Material.prototype.customProgramCacheKey&&m.uniformsGroups.length===0,
  'wrong exact current old mesh/material');
 const r=await Promise.all([hash(new Uint8Array(x.wire)),hash(new TextEncoder().encode(vs)),hash(new TextEncoder().encode(fs)),
  ...a.map(({ptr})=>hash(typed(ptr)))]);
 require(r[0]===OLD.wire&&r[1]===OLD.stockShader.vertexSHA256&&r[2]===OLD.stockShader.fragmentSHA256&&a.every(({sha},i)=>sha===r[i+3]),
  'source wire, material or typed tuple differs');
 const mode={value:0},draft=marker(m,mode),M=mesh.matrixWorld.toArray();
 const current=()=>x.current()&&mesh.geometry===g&&mesh.material===m&&mesh.parent===scene&&same(M,mesh.matrixWorld.elements)&&m.version===V&&
  g.index===ix&&ix?.array===raw&&ix?.version===iv&&compatibleOriginalE(ix)&&m.vertexShader===vs&&m.fragmentShader===fs&&a.every(q=>g.getAttribute(q.name)===q.a&&q.a.array===q.ptr&&q.a.version===q.version&&q.a.itemSize===q.item&&q.a.count===OLD.n);
 return {mesh,current,mode,draft,station,wharf};
}
