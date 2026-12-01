import {streetNativeBox} from '../queens-harbour-walls/street-raster-size.ts';
/** Private R-only Three r187 row lender. No automatic mounting, native run,
 * scene render, or flight/edit authorization is provided by this module. */
import {ACESFilmicToneMapping,BufferAttribute,BufferGeometry,Group,Material,Mesh,MeshBasicMaterial,
 MeshStandardMaterial,Object3D,PerspectiveCamera,REVISION,ShaderLib,Scene,SRGBColorSpace,
 type IUniform,type WebGLRenderer}from 'three';
import {QueensApronSeat}from '../queens-parking-apron/seat.ts';
import {SOURCE}from './source.ts';
import {QUIET_ROAD_ATTRIBUTE as ROLE,QUIET_ROAD_GAIN as GAIN,QUIET_ROAD_STOCK_HOOK as HOOK,
 composeQuietRoadFinish,quietRoadRoles,QUIET_ROAD_SPANS,QUIET_ROAD_ROWS}from './quiet-asphalt.ts';

const originalApronPaint=QueensApronSeat.prototype.paint;
const stockHook=SOURCE.road.sourceKey;
const raster=SOURCE.projection;
const names=Object.keys(SOURCE.road.attributes).sort() as Array<keyof typeof SOURCE.road.attributes>;
const onlyUniforms=SOURCE.road.sourceUniforms;
type RoleRoad=Mesh<BufferGeometry,MeshStandardMaterial>;
export type QueensQuietRoadSource=Readonly<{
 mesh:RoleRoad;tile:typeof SOURCE.tile;network:typeof SOURCE.network;
 /** Read-only check issued by the actual road registry, including its old
  * crossing material and visible cached tile. Never a shader-capability test. */
 current:()=>boolean;
}>;
export type QuietRoadSetup=Readonly<{
 renderer:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;
 source:QueensQuietRoadSource;signal:AbortSignal;allowed:()=>boolean;
 /** The very same published Q835 object the ordinary world paint uses. */
 apron?:QueensApronSeat;
}>;
type Paint=()=>void;
type Result=Readonly<{
 status:'stock'|'loaned'|'hold';restored:boolean;
 /** This sees Three's exact material callback, not physical framebuffer draw. */
 materialCallback?:boolean;reason?:string;
}>;
export type QuietRoadAdapter=Readonly<{
 live:()=>boolean;
 /** body starts after the existing apron wrapper, e.g. withQueensWall.
  * The adapter invokes the same existing apron seat exactly once even on its own fallback. */
 paint:(body:Paint,strength?:number)=>Result;dispose:()=>void;
}>;
type U=Record<string,IUniform>;
type NativeProgram={program:WebGLProgram;isReady:()=>boolean};
type Props={uniforms?:U;currentProgram?:NativeProgram};
const props=(r:WebGLRenderer,m:Material)=>r.properties.get(m)as Props;
type RenderList=ReturnType<WebGLRenderer['renderLists']['get']>;
type Row=RenderList['opaque'][number];
type Sort=RenderList['sort'];
const pass=(x:()=>boolean)=>{try{return x()===true;}catch{return false;}};
const words=(a:ArrayBufferView)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const bytes=(a:ArrayBufferView)=>Uint8Array.from(words(a));
const sha=async(x:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',x)),v=>v.toString(16).padStart(2,'0')).join('');
const hookWords=(v:string,f:string)=>new TextEncoder().encode(v+'\0'+f);
const signature=(x:readonly number[]|undefined,y:readonly number[]|undefined)=>
 x===y||(!!x&&!!y&&x.length===y.length&&x.every((v,i)=>v===y[i]));
const pause=()=>new Promise<void>(done=>setTimeout(done,16));
const exactLayout=(g:BufferGeometry)=>g.index===null&&g.getIndirect()===null&&g.groups.length===0&&
  Object.keys(g.morphAttributes).length===0&&!g.morphTargetsRelative&&g.drawRange.start===0&&g.drawRange.count===Infinity;
const sphereSig=(g:BufferGeometry)=>g.boundingSphere?[...g.boundingSphere.center.toArray(),g.boundingSphere.radius]:undefined;
const boxSig=(g:BufferGeometry)=>g.boundingBox?[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()]:undefined;
const rows=(l:RenderList)=>Array.isArray(l.opaque)&&Array.isArray(l.transparent)&&Array.isArray(l.transmissive);
const unchangedMeshHooks=(m:Object3D)=>m.onBeforeRender===Object3D.prototype.onBeforeRender&&m.onAfterRender===Object3D.prototype.onAfterRender;
const defaults=(m:MeshStandardMaterial)=>m.constructor===MeshStandardMaterial&&m.roughness===.98&&m.metalness===0&&m.opacity===1&&
 m.color.r===1&&m.color.g===1&&m.color.b===1&&m.emissive.r===0&&m.emissive.g===0&&m.emissive.b===0&&m.emissiveIntensity===1&&
 m.map===null&&m.lightMap===null&&m.aoMap===null&&m.emissiveMap===null&&m.bumpMap===null&&m.normalMap===null&&m.displacementMap===null&&
 m.roughnessMap===null&&m.metalnessMap===null&&m.alphaMap===null&&m.envMap===null&&m.clippingPlanes===null&&
 Object.keys(m.defines??{}).join() ==='STANDARD'&&
 Object.entries(SOURCE.road.sourceState).every(([k,v])=>(m as unknown as Record<string,unknown>)[k]===v);
const linked=(gl:WebGL2RenderingContext,p:NativeProgram|undefined):p is NativeProgram=>!!p?.program&&
 typeof p.isReady==='function'&&gl.isProgram(p.program);
const native=(gl:WebGL2RenderingContext,p:NativeProgram|undefined):p is NativeProgram=>linked(gl,p)&&
 p.isReady()&&gl.getProgramParameter(p.program,gl.LINK_STATUS)===true;
const stockCode=()=>({vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{} as U});
function rasterOK(x:QuietRoadSetup,g:WebGL2RenderingContext){
 const {renderer:r,scene:s,camera:c}=x,a=g.getContextAttributes(),p=g.getParameter(g.VIEWPORT) as Int32Array;
 const z=streetNativeBox(r.getPixelRatio(),g.drawingBufferWidth,g.drawingBufferHeight);
 return REVISION==='187'&&r.getContext()===g&&!g.isContextLost()&&!x.signal.aborted&&pass(x.allowed)&&
  a?.alpha===true&&a.depth===true&&a.antialias===true&&r.getRenderTarget()===null&&r.sortObjects&&
  r.capabilities.isWebGL2===true&&r.capabilities.logarithmicDepthBuffer&&!r.capabilities.reversedDepthBuffer&&
  !r.shadowMap.enabled&&!r.xr.enabled&&!r.xr.isPresenting&&!r.getScissorTest()&&!g.isEnabled(g.SCISSOR_TEST)&&
  r.autoClear&&r.autoClearColor&&r.autoClearDepth&&r.autoClearStencil&&r.info.autoReset&&
  r.outputColorSpace===SRGBColorSpace&&r.toneMapping===ACESFilmicToneMapping&&r.toneMappingExposure===1&&!!z&&
  r.clippingPlanes.length===0&&!r.localClippingEnabled&&s.overrideMaterial===null&&s.fog===null&&unchangedMeshHooks(s)&&
  g.getParameter(g.SAMPLES)===4&&g.getParameter(g.DEPTH_BITS)===24&&
  g.getParameter(g.ALPHA_BITS)===8&&g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)===null&&g.getParameter(g.READ_FRAMEBUFFER_BINDING)===null&&
  p?.length===4&&p[0]===0&&p[1]===0&&p[2]===z[0]&&p[3]===z[1]&&
  c.constructor===PerspectiveCamera&&c.parent===null&&c.layers.mask===1&&!c.view&&!c.reversedDepth&&
  c.aspect===1200/760&&c.fov===53&&c.near===.08&&c.far===350000&&c.zoom===1&&c.filmOffset===0&&
  c.projectionMatrix.elements.every((v,i)=>Math.fround(v)===raster[i])&&
  c.position.toArray().every(Number.isFinite)&&c.matrixWorld.elements.every(Number.isFinite)&&c.matrixWorldInverse.elements.every(Number.isFinite);
}
function roleArrayCorrect(a:Uint8Array,ref:Uint8Array){
 if(a.byteLength!==ref.byteLength||a.byteOffset%4||ref.byteOffset%4||a.byteLength%4)return false;
 const u=new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4),v=new Uint32Array(ref.buffer,ref.byteOffset,ref.byteLength/4);
 for(let j=0;j<v.length;j++)if(u[j]!==v[j])return false;
 return true;
}
export async function prepareQueensQuietRoad(x:QuietRoadSetup):Promise<QuietRoadAdapter|undefined>{
 let retire:(()=>void)|undefined,committed=false;
 try{
  if(!globalThis.crypto?.subtle||REVISION!=='187'||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)return;
  const {renderer:r,scene,camera,source,apron}=x,m=source?.mesh,g=m?.geometry,stock=m?.material;
  if(!(scene instanceof Scene)||!(camera instanceof PerspectiveCamera)||!m||
   source.tile!==SOURCE.tile||source.network!==SOURCE.network||m.constructor!==Mesh||
   !(stock instanceof MeshStandardMaterial)||stock.onBeforeRender!==Material.prototype.onBeforeRender||
   !(g instanceof BufferGeometry)||!exactLayout(g)||!defaults(stock))return;
  if(apron!==undefined&&(!(apron instanceof QueensApronSeat)||apron.constructor!==QueensApronSeat||
    apron.paint!==originalApronPaint))return;
  const gl=r.getContext()as WebGL2RenderingContext,draw=r.renderBufferDirect,parent=m.parent,
   list=r.renderLists.get(scene,0),sort=list.sort,sortD=Object.getOwnPropertyDescriptor(list,'sort');
  if(!('drawBuffers'in gl)||!('DRAW_FRAMEBUFFER_BINDING'in gl)||!pass(()=>rasterOK(x,gl))||!rows(list)||
     !sortD?.configurable||!sortD.writable||sortD.value!==sort||typeof sort!=='function'||typeof draw!=='function'||
     !parent||!(parent instanceof Group)||Object.getPrototypeOf(parent)!==Group.prototype||parent.name!==SOURCE.road.group||parent.parent!==scene||m.name!==SOURCE.road.meshName||
     Object.keys(g.attributes).sort().join()!==names.join())return;
  if(QUIET_ROAD_ROWS!==SOURCE.road.rows||HOOK!==SOURCE.road.shaderSha||
   QUIET_ROAD_SPANS.length!==SOURCE.road.spans.length||
   !QUIET_ROAD_SPANS.every((s,i)=>signature(s,SOURCE.road.spans[i])))return;
  const original=props(r,stock),stockProgram=original.currentProgram,stockUniforms=original.uniforms;
  if(!native(gl,stockProgram)||!stockUniforms||onlyUniforms.some(k=>!stockUniforms[k]))return;
  const ownedUniforms=Object.fromEntries(onlyUniforms.map(k=>[k,stockUniforms[k]]));
  const oldHook=stock.onBeforeCompile,oldKey=stock.customProgramCacheKey,stockVersion=stock.version;
  if(oldKey.call(stock)!==stockHook)return;
  const sb=sphereSig(g),bb=boxSig(g),sb0=g.boundingSphere,bb0=g.boundingBox;
  if(!sb||sb[3]<=0||!sb.every(Number.isFinite)||bb&&!bb.every(Number.isFinite))return;
  const env=scene.environment,envIntensity=scene.environmentIntensity,envRotation=scene.environmentRotation.toArray();
  const frameMesh={cast:m.castShadow,receive:m.receiveShadow,frustum:m.frustumCulled,layers:m.layers.mask,order:m.renderOrder};
  const fields=names.map(key=>{
   const a=g.getAttribute(key),p=SOURCE.road.attributes[key];
   const A=p.type==='Float32Array'?Float32Array:p.type==='Int8Array'?Int8Array:Uint8Array;
   if(!(a instanceof BufferAttribute)||!(a.array instanceof A)||a.array.byteLength!==p.bytes||a.count!==QUIET_ROAD_ROWS||
     a.itemSize!==p.size||a.normalized!==p.normalized)return;
   const fieldBytes=words(a.array),stride=a.itemSize*a.array.BYTES_PER_ELEMENT;
   const selected=QUIET_ROAD_SPANS.map(([first,last])=>({start:first*stride,signed:fieldBytes.slice(first*stride,last*stride)}));
   return {key,a,array:a.array,version:a.version,usage:a.usage,gpuType:a.gpuType,p,selected};
  });
  if(fields.some(v=>!v))return;
  const f=fields.filter(v=>!!v);
  const sameBank=(owner:BufferGeometry,verifySelected:boolean)=>f.every(({key,a,array,version,p,usage,gpuType,selected})=>
   owner.getAttribute(key)===a&&a.array===array&&a.version===version&&a.usage===usage&&a.gpuType===gpuType&&
   a.itemSize===p.size&&a.count===QUIET_ROAD_ROWS&&a.normalized===p.normalized&&
   (!verifySelected||selected.every(({start,signed})=>{
    const w=words(a.array);
    for(let i=0;i<signed.length;i++)if(w[start+i]!==signed[i])return false;
    return true;
   })));
  const rootStill=()=>pass(()=>rasterOK(x,gl)&&source.current()&&source.mesh===m&&source.tile===SOURCE.tile&&source.network===SOURCE.network&&
   m.geometry===g&&m.material===stock&&m.parent===parent&&parent.parent===scene&&parent.visible&&scene.visible&&m.visible&&m.name===SOURCE.road.meshName&&
   parent.name===SOURCE.road.group&&scene.children.filter(q=>q instanceof Group&&Object.getPrototypeOf(q)===Group.prototype&&q.visible&&q.name===SOURCE.road.group).length===1&&
   m.position.x===SOURCE.road.matrix[12]&&m.position.y===0&&m.position.z===SOURCE.road.matrix[14]&&
   m.quaternion.x===0&&m.quaternion.y===0&&m.quaternion.z===0&&m.quaternion.w===1&&m.scale.x===1&&m.scale.y===1&&m.scale.z===1&&
   m.matrixWorld.elements.every((v,i)=>v===SOURCE.road.matrix[i])&&m.layers.test(camera.layers)&&m.layers.mask===frameMesh.layers&&
   m.castShadow===frameMesh.cast&&m.receiveShadow===frameMesh.receive&&m.frustumCulled===frameMesh.frustum&&m.renderOrder===frameMesh.order&&
   unchangedMeshHooks(m)&&exactLayout(g)&&g.boundingSphere===sb0&&g.boundingBox===bb0&&signature(sphereSig(g),sb)&&signature(boxSig(g),bb)&&
   Object.keys(g.attributes).sort().join()===names.join()&&sameBank(g,true)&&
   stock.version===stockVersion&&stock.onBeforeRender===Material.prototype.onBeforeRender&&stock.onBeforeCompile===oldHook&&stock.customProgramCacheKey===oldKey&&
   oldKey.call(stock)===stockHook&&defaults(stock)&&scene.environment===env&&scene.environmentIntensity===envIntensity&&
   scene.environmentRotation.toArray().every((v,i)=>v===envRotation[i])&&
   props(r,stock).currentProgram===stockProgram&&props(r,stock).uniforms===stockUniforms&&native(gl,stockProgram)&&
   onlyUniforms.every(k=>stockUniforms[k]===ownedUniforms[k]));
  if(!rootStill()||r.renderBufferDirect!==draw||list.sort!==sort)return;
  const old=stockCode();oldHook.call(stock,old as Parameters<typeof oldHook>[0],r);
  if(Object.keys(old.uniforms).sort().join()!==onlyUniforms.join()||
   onlyUniforms.some(k=>!old.uniforms[k]||!Object.is(old.uniforms[k].value,ownedUniforms[k].value))||
   await sha(hookWords(old.vertexShader,old.fragmentShader))!==HOOK)return;
  const [body,hashes]=await Promise.all([
   (async()=>{const a=quietRoadRoles();return a&&await sha(bytes(a))===SOURCE.road.roleSha?a:undefined;})(),
   Promise.all(f.map(({a})=>sha(bytes(a.array)))),
  ]);
  if(!body||!rootStill()||!hashes.every((h,i)=>h===f[i].p.sha))return;
  const oldStyle=g.getAttribute('roadSurface').array,oldCross=g.getAttribute('crossingSlot').array;
  for(const [first,last]of QUIET_ROAD_SPANS)for(let i=first;i<last;i++)
   if(oldStyle[i*2+1]!==64||oldCross[i]!==0)return;
  const coat=composeQuietRoadFinish(old,'graphite');if(!coat)return;
  const alternative=new BufferGeometry(),roleReference=body.slice(),role=new BufferAttribute(body,1,false),helper=new MeshBasicMaterial({visible:false});
  const art=stock.clone(),gain={value:0};
  for(const {key,a}of f)alternative.setAttribute(key,a);
  alternative.setAttribute(ROLE,role);
  alternative.boundingSphere=sb0!.clone();alternative.boundingBox=bb0?.clone()??null;
  const s1=alternative.boundingSphere,s2=alternative.boundingBox,roleGPU=role.gpuType,roleUsage=role.usage;
  const carrier=new Mesh(alternative,helper);
  carrier.frustumCulled=false;carrier.layers.mask=m.layers.mask;carrier.visible=false;
  carrier.position.copy(m.position);carrier.quaternion.copy(m.quaternion);carrier.scale.copy(m.scale);
  retire=()=>{
   if(carrier.parent===scene)scene.remove(carrier);
   // WebGLGeometries.dispose walks attributes. Drop shared original banks
   // first so this cannot retire the native stock VBO/program/textures.
   for(const k of names)alternative.deleteAttribute(k);
   alternative.dispose();helper.dispose();art.dispose();
  };
  const artKey=stockHook+'|queens-harbour-r1350-r1551-literal-graphite-v3';
  art.customProgramCacheKey=()=>artKey;
  let poisoned=false,composed=false;
  art.onBeforeCompile=(s,rr)=>{
   oldHook.call(stock,s,rr);
   if(poisoned||s.vertexShader!==old.vertexShader||s.fragmentShader!==old.fragmentShader||
      onlyUniforms.some(k=>!s.uniforms[k]||!Object.is(s.uniforms[k].value,ownedUniforms[k].value))){
    poisoned=true;return;
   }
   s.vertexShader=coat.vertexShader;s.fragmentShader=coat.fragmentShader;
   Object.assign(s.uniforms,ownedUniforms,{[GAIN]:gain});composed=true;
  };
  let busy=false,dead=false,broke=false;
  type Frame=Readonly<{material:(renderer:unknown,sc:unknown,cam:unknown,geometry:unknown,object:unknown,group:unknown)=>void}>;
  let active:Frame|undefined;
  const onArt:typeof art.onBeforeRender=function(renderer,s,c,q,o,group){active?.material(renderer,s,c,q,o,group);};
  art.onBeforeRender=onArt;
  const probe=new Mesh(alternative,art);probe.castShadow=m.castShadow;probe.receiveShadow=m.receiveShadow;
  const result=r.compile(probe,camera,scene);
  const program=props(r,art).currentProgram;
  if(!composed||poisoned||result.size!==1||!result.has(art)||!linked(gl,program))return;
  for(let tries=0;!program.isReady();tries++){
   if(tries>=160||!rootStill()||poisoned||props(r,art).currentProgram!==program)return;
   await pause();
  }
  const gainLocation=gl.getUniformLocation(program.program,GAIN);
  if(!rootStill()||r.renderBufferDirect!==draw||list.sort!==sort||poisoned||!native(gl,program)||gainLocation===null||
   gl.getAttribLocation(program.program,ROLE)<0||props(r,art).uniforms?.[GAIN]!==gain||
   onlyUniforms.some(k=>props(r,art).uniforms?.[k]!==ownedUniforms[k]))return;
  const artVersion=art.version,compile=art.onBeforeCompile,custom=art.customProgramCacheKey;
  scene.add(carrier);
  const intact=()=>!dead&&!broke&&!poisoned&&rootStill()&&r.renderLists.get(scene,0)===list&&
   alternative.boundingSphere===s1&&alternative.boundingBox===s2&&signature(sphereSig(alternative),sb)&&signature(boxSig(alternative),bb)&&
   exactLayout(alternative)&&Object.keys(alternative.attributes).length===names.length+1&&sameBank(alternative,false)&&
   alternative.getAttribute(ROLE)===role&&role.array===body&&role.version===0&&role.count===QUIET_ROAD_ROWS&&role.itemSize===1&&
   role.usage===roleUsage&&role.gpuType===roleGPU&&!role.normalized&&roleArrayCorrect(body,roleReference)&&
   carrier.geometry===alternative&&carrier.material===helper&&!helper.visible&&carrier.layers.mask===m.layers.mask&&
   carrier.parent===scene&&!carrier.frustumCulled&&
   art.version===artVersion&&art.onBeforeCompile===compile&&art.onBeforeRender===onArt&&art.customProgramCacheKey===custom&&
   custom()===artKey&&defaults(art)&&props(r,art).currentProgram===program&&native(gl,program)&&
   props(r,art).uniforms?.[GAIN]===gain&&onlyUniforms.every(k=>props(r,art).uniforms?.[k]===ownedUniforms[k]);
  const live=()=>!busy&&!carrier.visible&&gain.value===0&&r.renderBufferDirect===draw&&list.sort===sort&&pass(intact);
  // Capture the original published entrypoint once. No generic foreign
  // wrapper gets to present an inner sort as the official K27 transaction.
  const invoke=(body:Paint)=>{if(apron)Reflect.apply(originalApronPaint,apron,[body]);else body();};
  const paint=(body:Paint,strength=1):Result=>{
   if(typeof body!=='function')throw new TypeError('Expected existing synchronous Queens world paint');
   const originalPaint=(reason:string):Result=>{invoke(body);return{status:'stock',restored:true,reason};};
   if(!live()||!Number.isFinite(strength)||strength<=0||strength>1)return originalPaint('not prepared or zero local strength');
   const frame=r.info.render.frame;
   if(!Number.isSafeInteger(frame)||!rows(list))return originalPaint('no exact stock renderer frame');
   const pre=Object.getOwnPropertyDescriptor(list,'sort');
   if(!pre?.configurable||!pre.writable||pre.value!==sort)return originalPaint('exact sort slot not available');
   let captured:Sort|undefined,loan:Row|undefined,sorts=0,entered=0,materialCallback=false,restored=true,problem:string|undefined;
   const err=(s:string)=>{problem??=s;};
   const wrapped:Sort=function(this:RenderList,...params){
    Reflect.apply(sort,this,params); // original comparators always see original material and geometry
    if(++sorts!==1||this!==list||!captured||list.sort!==captured||
      r.info.render.frame!==frame+1||list.transmissive.length!==0||!carrier.visible||!pass(intact)){
     err('not one admitted exact original opaque sort');return;
    }
    const hits=list.opaque.filter(a=>a.object===m);
    if(hits.length!==1||hits[0].geometry!==g||hits[0].material!==stock||hits[0].group!==null||
       list.transparent.some(a=>a.object===m)||list.transmissive.some(a=>a.object===m)||
       [...list.opaque,...list.transparent].some(a=>a.object===carrier||a.geometry===alternative||a.material===art)){
     err('changed/duplicate road row or unexpectedly visible carrier');return;
    }
    const row=hits[0],gd=Object.getOwnPropertyDescriptor(row,'geometry'),md=Object.getOwnPropertyDescriptor(row,'material');
    if(Object.getPrototypeOf(row)!==Object.prototype||!gd?.writable||gd.value!==g||!md?.writable||md.value!==stock){
     err('road row write disabled');return;
    }
    // Do not change row.key/id/group/z/object; K27 will inspect its own
    // original row after this original-sort call returns to its host.
    loan=row;row.geometry=alternative;row.material=art;
   };
   const captureWorld=()=>{
    if(++entered!==1){err('duplicate callback from apron host');return;}
    const at=Object.getOwnPropertyDescriptor(list,'sort'),inner=at?.value;
    if(r.renderBufferDirect!==draw||r.info.render.frame!==frame||!pass(intact)||
       !at?.configurable||at.writable!==pre.writable||at.enumerable!==pre.enumerable||
       typeof inner!=='function'||(inner!==wrapped&&(!apron||inner===sort))){
     err('unsupported live sort nesting');body();return;
    }
    // This is inside exactly the published K27 Seat's callback and before
    // the Q lease. No property is written on the inner K wrapper. R outer
    // applies the stock comparator; K remains the actual innermost identity.
    captured=inner;carrier.visible=true;
    try{body();}
    finally{carrier.visible=false;gain.value=0;}
   };
   active={material:(renderer,s,c,q,o,group)=>{
    if(materialCallback||!loan||!captured||list.sort!==captured||r.info.render.frame!==frame+1||
      renderer!==r||s!==scene||c!==camera||q!==alternative||o!==m||group!==null||loan.object!==m||
      loan.geometry!==alternative||loan.material!==art||!pass(intact)){
     gain.value=0;err('alternate renderer material callback refused');return;
    }
    materialCallback=true;gain.value=strength;
   }};
   if(!Reflect.defineProperty(list,'sort',{...pre,value:wrapped})){
    active=undefined;return originalPaint('opaque sort refused loan');
   }
   busy=true;
   try{invoke(captureWorld);} // never replay a foreign paint error
   finally{
    gain.value=0;active=undefined;carrier.visible=false;
    if(loan){
     if(loan.object===m){
      if(loan.geometry===alternative)restored=Reflect.set(loan,'geometry',g)&&restored;
      else if(loan.geometry!==g)restored=false;
      if(loan.material===art)restored=Reflect.set(loan,'material',stock)&&restored;
      else if(loan.material!==stock)restored=false;
     }else restored=false;
    }
    if(list.sort===wrapped)restored=Reflect.defineProperty(list,'sort',pre)&&restored;
    else if(list.sort!==sort)restored=false;
    busy=false;
    if(!restored)broke=true;
    if(dead)retire?.();
   }
   restored=restored&&m.geometry===g&&m.material===stock&&unchangedMeshHooks(m)&&r.renderBufferDirect===draw&&list.sort===sort;
   if(!restored)broke=true;
   if(!problem&&restored&&entered===1&&sorts===1&&materialCallback&&r.info.render.frame===frame+1)
    return{status:'loaned',restored:true,materialCallback:true};
   return{status:'hold',restored,materialCallback,reason:problem??'ordinary frame, linked render callback or restoration missing'};
  };
  if(!live())return;
  committed=true;
  return Object.freeze({live,paint,dispose(){
   if(dead)return;
   dead=true;
   if(!busy)retire?.();
  }});
 }catch{return;}
 finally{if(!committed)retire?.();}
}
export const QUIET_ROAD_NATIVE_SCOPE=Object.freeze({
 base:SOURCE.base,network:SOURCE.network,tile:SOURCE.tile,rows:SOURCE.road.rows,
 stockHook:SOURCE.road.shaderSha,roleSHA:SOURCE.road.roleSha,role:ROLE,gain:GAIN,
 metadata:'private role carrier; caller-specific native proof and authority required'
});
