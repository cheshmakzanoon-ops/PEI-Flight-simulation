import {BufferAttribute,BufferGeometry,Mesh,MeshStandardMaterial,ShaderMaterial,Material,Vector2,DoubleSide,FrontSide,
 CustomBlending,AddEquation,OneFactor,ZeroFactor,REVISION,ShaderLib,type Scene,type Camera,type WebGLRenderer} from 'three';
import wire from './SIGNED-OWNERS.json' with {type:'json'};
import {graftLiveRoad,roadLane} from './live-road.ts';
import {graftWorldVerge,vergeABI} from './verge.ts';

export type Lane='road'|'ground';
export type OptIn=Readonly<{road:boolean;verge:boolean}>;
export const STOCK:OptIn=Object.freeze({road:false,verge:false});
const freezeDepth=<T,>(x:T):T=>{
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){
  Object.freeze(x);for(const p of Object.values(x as Record<string,unknown>))freezeDepth(p);
 }
 return x;
};
export const LIVE_SCOPE=freezeDepth(wire);
type Shape=typeof wire.owners[Lane];
type Owner=Mesh<BufferGeometry,Material>;
type Ref=Readonly<{mesh:Owner;resident:()=>boolean}>;
type Args=Parameters<WebGLRenderer['renderBufferDirect']>;
export type Epoch=Readonly<{renderer:WebGLRenderer;scene:Scene;camera:Camera;
 route:'kensington-broadway-low';view:3;flying:true;selected:true;opted:true}>;
export type NativeProof=Readonly<{
 /** Trusted host verifies a real separate original+neutral native run in this
  * context, and re-attests program/source/texture/GL-state and VAO lanes now. */
 renderer:WebGLRenderer;scene:Scene;camera:Camera;lane:Lane;mesh:Owner;
 original:Material;substitute:Material;oldProgram:WebGLProgram;activeProgram:WebGLProgram;
 baseDelegate:WebGLRenderer['renderBufferDirect'];
 /** Must be query-only. Must not change renderer actions or set flight flags. */
 current:()=>boolean;
 /** Called at the actual candidate GL draw, should pin actual original/alias
  * lane buffers, geometry/EBO type, uploaded matrices, original samplers,
  * versions, sampler bindings/raster, and exact expected linked sources. */
 acceptActual:(gl:WebGL2RenderingContext)=>boolean;
}>;
type Live=Readonly<{owner:Owner;base:Material;art:Material;gain:{value:number};kind:Lane;still:()=>boolean;dispose:()=>void}>;
const mp=['depthTest','depthWrite','depthFunc','colorWrite','side','shadowSide','transparent','alphaHash','alphaToCoverage','alphaTest',
 'opacity','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','visible','fog','toneMapped','blending','premultipliedAlpha',
 'blendEquation','blendSrc','blendDst','blendEquationAlpha','blendSrcAlpha','blendDstAlpha','stencilWrite','stencilFunc',
 'clippingPlanes','clipIntersection','clipShadows','vertexColors','dithering','forceSinglePass','onBeforeRender'] as const;
const fields=(a:Material)=>mp.map(k=>(a as unknown as Record<string,unknown>)[k]);
const eq=(x:readonly unknown[],y:readonly unknown[])=>x.length===y.length&&x.every((a,i)=>Object.is(a,y[i]));
const dataKeys=['position','normal','uv','color','roadSurface'] as const;
const cryptoBytes=async(a:ArrayBufferView)=>{
 const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),h=await crypto.subtle.digest('SHA-256',Uint8Array.from(b));
 return Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('');
};
const cryptoText=(s:string)=>cryptoBytes(new TextEncoder().encode(s));
const uniform=(shape:Shape)=>{
 const z=shape.metric;
 const v=(x:number[])=>new Vector2(x[0],x[1]);
 return {origin:{value:v(z.origin)},along:{value:v(z.along)},across:{value:v(z.across)},gain:{value:0}};
};
const sameArgs=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const samplerShape=(m:MeshStandardMaterial)=>[m.color.r,m.color.g,m.color.b,m.emissive.r,m.emissive.g,m.emissive.b,m.emissiveIntensity,
 m.roughness,m.metalness,m.map,m.normalMap,m.aoMap,m.bumpMap,m.lightMap,m.envMap,m.alphaMap,m.roughnessMap,m.metalnessMap,
 m.displacementMap,m.wireframe,m.flatShading,m.normalMapType,m.envMapIntensity,m.defines];
const shaderCommon=(m:ShaderMaterial)=>[m.vertexShader,m.fragmentShader,m.uniforms,m.uniformsGroups,m.extensions,m.defines,
 m.defaultAttributeValues,m.lights,m.clipping,m.glslVersion,m.linewidth,m.wireframe,m.wireframeLinewidth];

function forkRoad(m:MeshStandardMaterial,p:Shape){
 const originalHook=m.onBeforeCompile,tag=m.customProgramCacheKey(),u=uniform(p);
 if(tag!=='pei-road-surface-v3-pavement|mapped-aggregate-b1'||m.roughness!==.98||m.metalness!==0||m.map||
    m.side!==DoubleSide||!m.vertexColors||m.blending!==CustomBlending||m.blendEquation!==AddEquation||
    m.blendSrc!==OneFactor||m.blendDst!==ZeroFactor||m.blendEquationAlpha!==AddEquation||
    m.blendSrcAlpha!==ZeroFactor||m.blendDstAlpha!==OneFactor||
    !m.alphaToCoverage||!m.polygonOffset||m.polygonOffsetFactor!==-2||m.polygonOffsetUnits!==-2)
  throw Error('different original signed road raster/material');
 // StandardMaterial.copy references map objects; this admitted lane has no map
 // property on the material and receives stock sampler refs from stock hook.
 const a=new MeshStandardMaterial().copy(m);a.name=m.name;
 a.customProgramCacheKey=()=>tag+'|'+roadLane;
 a.onBeforeCompile=(s,r)=>{
  Reflect.apply(originalHook,m,[s,r]);
  const out=graftLiveRoad(s.vertexShader,s.fragmentShader);
  const options={krOrigin:u.origin,krAlong:u.along,krAcross:u.across,krGain:u.gain};
  if(Object.keys(options).some(k=>Object.hasOwn(s.uniforms,k)))throw Error('unexpected road uniform');
  Object.assign(s,out);Object.assign(s.uniforms,options);
 };
 return {a,u,shader:()=>samplerShape(m)};
}
function forkGround(m:ShaderMaterial,p:Shape){
 const u=uniform(p);
 if(m.side!==FrontSide||('isRawShaderMaterial'in m&&m.isRawShaderMaterial)||m.uniformsGroups.length||m.alphaToCoverage||m.polygonOffset||
    m.onBeforeCompile!==Material.prototype.onBeforeCompile)throw Error('different regular ground material');
 const f=graftWorldVerge(m.vertexShader,m.fragmentShader);
 const a=new ShaderMaterial();Material.prototype.copy.call(a,m);
 // Deliberately never ShaderMaterial.clone() / UniformsUtils.clone: it can
 // increment an original Texture.Source version. Preserve the actual wrappers.
 a.vertexShader=f.vertexShader;a.fragmentShader=f.fragmentShader;
 a.uniforms={...m.uniforms};
 const add={kvOrigin:u.origin,kvAlong:u.along,kvAcross:u.across,kvRoadHalf:{value:p.metric.halfWidthM},kvGain:u.gain};
 if(Object.keys(add).some(k=>Object.hasOwn(m.uniforms,k)))throw Error('unexpected floor uniform');
 Object.assign(a.uniforms,add);
 a.uniformsGroups=m.uniformsGroups;a.extensions=m.extensions;a.defines=m.defines;a.defaultAttributeValues=m.defaultAttributeValues;
 a.lights=m.lights;a.clipping=m.clipping;a.glslVersion=m.glslVersion;a.linewidth=m.linewidth;
 a.wireframe=m.wireframe;a.wireframeLinewidth=m.wireframeLinewidth;
 const tag=m.customProgramCacheKey();a.customProgramCacheKey=()=>tag+'|'+vergeABI;
 return {a,u,shader:()=>shaderCommon(m)};
}
async function enroll(kind:Lane,r:Ref){
 const p=wire.owners[kind],o=r.mesh,g=o.geometry,base=o.material,parent=o.parent;
 if(REVISION!=='187'||!globalThis.crypto?.subtle||!r.resident()||!parent||!o.visible||o.castShadow||Array.isArray(base)||
    !base.visible||!base.colorWrite||!base.depthTest||!base.depthWrite||base.opacity!==1||base.transparent||base.alphaTest||base.alphaHash||
    !sameArgs(o.matrixWorld.toArray(),p.matrix)||o.geometry.groups.length||o.geometry.drawRange.start!==0||
    o.geometry.drawRange.count!==Infinity||g.indirect||Object.keys(g.morphAttributes).length||
    (kind==='road'&&(!(base instanceof MeshStandardMaterial)||g.index))||
    (kind==='ground'&&(!(base instanceof ShaderMaterial)||!g.index)))return;
 const nominal=Object.entries(p.lanes).map(([name,raw])=>{
  const a=name==='index'?g.index:g.getAttribute(name);
  if(!(a instanceof BufferAttribute)||a.itemSize!==raw.size||a.count!==raw.count||a.normalized!==raw.normalized||
     a.version!==raw.version||a.array.constructor.name!==raw.type||a.gpuType!==1015||('isInstancedBufferAttribute'in a&&a.isInstancedBufferAttribute))
   throw Error('original road/floor typed native source differs');
  return {name,a,array:a.array,shape:raw};
 });
 const all=Object.keys(g.attributes).sort();
 if(kind==='road'&&!eq(all,['color','normal','position','roadSurface']))return;
 if(kind==='ground'&&!eq(all,['normal','position','uv'])&&!eq(all,['position','uv']))return;
 const remaining=all.filter(x=>!nominal.some(n=>n.name===x)).map(name=>{
  const a=g.getAttribute(name);
  if(!(a instanceof BufferAttribute)||a.itemSize!==3||a.count!==12769)throw Error('invalid inactive regular normal lane');
  return {name,a,arr:a.array,version:a.version};
 });
 const inputs=[base.version,base.onBeforeCompile,base.customProgramCacheKey,base.customProgramCacheKey(),
  o.onBeforeRender,o.onAfterRender,o.layers.mask,o.renderOrder,o.receiveShadow];
 const initial=fields(base);
 const A=kind==='road'?forkRoad(base as MeshStandardMaterial,p):forkGround(base as ShaderMaterial,p),special=A.shader();
 const a0=fields(A.a), altState=()=>[A.a.version,A.a.onBeforeCompile,A.a.customProgramCacheKey,A.a.customProgramCacheKey(),
  ...A.u.origin.value.toArray(),...A.u.along.value.toArray(),...A.u.across.value.toArray()];
 const altPin=altState();
 const extra=kind==='ground'?Object.entries((base as ShaderMaterial).uniforms):undefined;
 const matNorm=A.a instanceof MeshStandardMaterial?samplerShape(A.a):shaderCommon(A.a as ShaderMaterial);
 let alive=true,disposed=false;
 const mark=()=>{alive=false;};
 for(const item of [g,base,A.a])item.addEventListener('dispose',mark);
 const still=()=>alive&&r.resident()&&o.parent===parent&&o.visible&&!o.castShadow&&o.geometry===g&&o.material===base&&(kind==='road'?g.index===null:g.index!==null)&&
  sameArgs(o.matrixWorld.toArray(),p.matrix)&&g.groups.length===0&&!g.indirect&&Object.keys(g.morphAttributes).length===0&&
  g.drawRange.start===0&&g.drawRange.count===Infinity&&eq(Object.keys(g.attributes).sort(),all)&&
  eq(inputs,[base.version,base.onBeforeCompile,base.customProgramCacheKey,base.customProgramCacheKey(),o.onBeforeRender,o.onAfterRender,o.layers.mask,o.renderOrder,o.receiveShadow])&&
  eq(initial,fields(base))&&eq(a0,fields(A.a))&&eq(altPin,altState())&&eq(special,A.shader())&&
  eq(matNorm,A.a instanceof MeshStandardMaterial?samplerShape(A.a):shaderCommon(A.a as ShaderMaterial))&&
  (!extra||extra.every(([k,u])=>(base as ShaderMaterial).uniforms[k]===u))&&
  nominal.every(q=>(q.name==='index'?g.index:g.getAttribute(q.name))===q.a&&q.a.array===q.array&&
   q.a.version===q.shape.version&&q.a.normalized===q.shape.normalized&&q.a.count===q.shape.count&&q.a.itemSize===q.shape.size)&&
  remaining.every(q=>q.a===g.getAttribute(q.name)&&q.a.array===q.arr&&q.a.version===q.version);
 const dispose=()=>{if(disposed)return;disposed=true;mark();for(const item of [g,base,A.a])item.removeEventListener('dispose',mark);A.a.dispose();};
 try{
  if(!eq(a0,initial)||!still())throw Error('material fork changes original paint state');
  const all=await Promise.all(nominal.map(async q=>await cryptoBytes(q.array)===q.shape.sha256));
  if(all.some(v=>!v)||!still())throw Error('original native CPU attribute digests differ');
  if(kind==='ground'){
   const b=base as ShaderMaterial;
   // Linked archive and raw ShaderMaterial have different source encoding.
   // Full native hashes are required in the separate warm device certificate,
   // not mislabeled by comparing raw .vertexShader to the linked string.
   if(!b.fragmentShader.includes('peiairSurface')||!b.vertexShader.includes('p=w.xyz;'))throw Error('different original ground profile');
  }else{
   const mock={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}};
   A.a.onBeforeCompile(mock as Parameters<Material['onBeforeCompile']>[0],undefined!);
  }
  return {owner:o,base,art:A.a,gain:A.u.gain,kind,still,dispose} satisfies Live;
 }catch{dispose();return;}
}

function glNormal(gl:WebGL2RenderingContext){
 if(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||
    gl.drawingBufferWidth!==1200||gl.drawingBufferHeight!==760||gl.getParameter(gl.SAMPLES)!==4)return false;
 const a=gl.getContextAttributes();
 return a?.alpha===true&&a.antialias===true;
}
function renderAtLeaf(q:Live,e:Epoch,t:NativeProof,delegate:WebGLRenderer['renderBufferDirect'],a:Args){
 const ctx=e.renderer.getContext();
 if(!('drawArraysInstanced'in ctx))return false;
 const gl=ctx as WebGL2RenderingContext;
 if(t.renderer!==e.renderer||t.scene!==e.scene||t.camera!==e.camera||t.mesh!==q.owner||t.lane!==q.kind||
    t.original!==q.base||t.substitute!==q.art||t.baseDelegate!==delegate||t.activeProgram===t.oldProgram||!t.current()||!q.still()||
    !glNormal(gl)||!gl.isProgram(t.oldProgram)||!gl.isProgram(t.activeProgram)||
    !gl.getProgramParameter(t.oldProgram,gl.LINK_STATUS)||!gl.getProgramParameter(t.activeProgram,gl.LINK_STATUS))return false;
 const n=wire.owners[q.kind].command,arrays=gl.drawArrays,elements=gl.drawElements;
 let issued=false,owned=true;
 function ok(which:string,data:readonly number[]){
  if(issued||!owned||which!==n.type||!sameArgs(data,n.args)||!q.still()||!t.current()||!glNormal(gl)||
     gl.getParameter(gl.CURRENT_PROGRAM)!==t.activeProgram||!t.acceptActual(gl))return false;
  const uniform=gl.getUniformLocation(t.activeProgram,q.kind==='road'?'krGain':'kvGain');
  return !!uniform&&gl.getUniform(t.activeProgram,uniform)===1;
 }
 const ar:typeof arrays=function(this:WebGL2RenderingContext,...data){
  try{if(this!==gl||gl.drawArrays!==ar||!ok('drawArrays',data))return;}catch{return;}
  issued=true;Reflect.apply(arrays,this,data);
 };
 const idx:typeof elements=function(this:WebGL2RenderingContext,...data){
  try{if(this!==gl||gl.drawElements!==idx||!ok('drawElements',data))return;}catch{return;}
  issued=true;Reflect.apply(elements,this,data);
 };
 try{
  q.gain.value=1;gl.drawArrays=ar;gl.drawElements=idx;
  try{Reflect.apply(delegate,e.renderer,[a[0],a[1],a[2],q.art,a[4],a[5]]);}
  catch(error){if(issued)throw new IssuedAfterError(error);}
  owned=gl.drawArrays===ar&&gl.drawElements===idx;
  if(!owned)throw new IssuedAfterError(Error('foreign GL callback replaced during candidate'));
  return issued;
 }finally{
  q.gain.value=0;
  if(gl.drawArrays===ar)gl.drawArrays=arrays;
  if(gl.drawElements===idx)gl.drawElements=elements;
 }
}
class IssuedAfterError extends Error{
 constructor(cause:unknown){super('Road/ground candidate submitted before failure, no second or sibling paint', {cause});}
}
export async function prepareKensingtonStreet(args:Readonly<{
 road?:Ref;ground?:Ref;rawRoadSHA256:string; routeAllowed:(e:Epoch)=>boolean
}>){
 const tryLane=async(kind:Lane,ref?:Ref)=>{try{return ref?await enroll(kind,ref):undefined;}catch{return;}};
 const [road,ground]=args.rawRoadSHA256===wire.rawNRNSourceSHA256?await Promise.all([
  tryLane('road',args.road),tryLane('ground',args.ground)]):[undefined,undefined];
 const slots={road,ground};let toggles=STOCK,busy=false,retired=false;
 return Object.freeze({
  /** Source-only handles for a separately authorized, default-zero native warm.
   * Loading is not enabling. Do not render a candidate before real neutral proof. */
  study(lane:Lane){
   const q=slots[lane];if(retired||!q?.still()||lane==='ground'&&!road?.still())return;
   return Object.freeze({object:q.owner,original:q.base,alternate:q.art});
  },
  set(next:OptIn){
   if(busy||retired||typeof next.road!=='boolean'||typeof next.verge!=='boolean')return false;
   toggles=Object.freeze({road:next.road,verge:next.verge});return true;
  },
  paint(e:Epoch,native:Partial<Record<Lane,NativeProof>>,drawOld:()=>void){
   if(busy)throw Error('not a reentrant observer');
   let allow=false;try{
    allow=!retired&&(toggles.road||toggles.verge)&&e.route==='kensington-broadway-low'&&e.view===3&&e.flying&&e.selected&&e.opted&&args.routeAllowed(e);
   }catch{}
   if(!allow){drawOld();return;}
   const r=e.renderer,old=r.renderBufferDirect,seen=new Set<Lane>();
   const eligible=(q:Live|undefined)=>{
    try{
     const t=q&&native[q.kind];
     if(!q||!t||!(q.kind==='road'?toggles.road:toggles.verge&&road?.still())||!q.still()||
       t.renderer!==r||t.scene!==e.scene||t.camera!==e.camera||t.baseDelegate!==old||
       t.mesh!==q.owner||t.lane!==q.kind||t.original!==q.base||t.substitute!==q.art||!t.current())return;
     return t;
    }catch{return;}
   };
   // Without one actual authorizing leaf, never change the old frame callback
   // at all. The verge toggle is independent of the road *color effect*, not
   // independent of there still being the exact physical old road beside it.
   if(!eligible(road)&&!eligible(ground)){drawOld();return;}
   const tap:typeof old=function(this:WebGLRenderer,...a:Args){
    if(r.renderBufferDirect!==tap||this!==r){Reflect.apply(old,this,a);return;}
    const q=[road,ground].find(x=>x?.owner===a[4]);
    // Preserve the original callback's own identity for every delegated
    // peer and original leaf. Never overwrite an intervening foreign owner.
    r.renderBufferDirect=old;
    try{
     const proof=eligible(q);
     if(q&&proof&&!seen.has(q.kind)&&a[0]===e.camera&&a[1]===e.scene&&
        a[2]===q.owner.geometry&&a[3]===q.base&&a[5]===null){
      seen.add(q.kind);
      try{if(renderAtLeaf(q,e,proof,old,a))return;}
      catch(error){if(error instanceof IssuedAfterError)throw error;}
     }
     Reflect.apply(old,this,a);
    }finally{if(r.renderBufferDirect===old)r.renderBufferDirect=tap;}
   };
   try{busy=true;r.renderBufferDirect=tap;drawOld();}
   finally{if(r.renderBufferDirect===tap)r.renderBufferDirect=old;busy=false;}
  },
  dispose(){if(busy)return;retired=true;toggles=STOCK;road?.dispose();ground?.dispose();}
 });
}
