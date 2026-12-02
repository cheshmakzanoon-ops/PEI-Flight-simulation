import {DoubleSide,LessEqualDepth,Material,Mesh,NormalBlending,Object3D,REVISION,Scene,ShaderMaterial,
 type BufferGeometry,type PerspectiveCamera,type WebGLRenderer} from 'three';
import {Q428} from './pins.ts';
import {timber428} from './timber-428.ts';
import {pinBanks} from './banks.ts';
import {cached,pinnedAttached} from './attached.ts';
const allows=(f:()=>boolean)=>{try{return f()===true;}catch{return false;}};
import type{ExactRowOffer}from'./shared-post-sort-loan.ts';

export const ROUTE428='north-rustico-harbour-low';
export type Phase428='dispatch'|'begin'|'flight';
export type PreparedOriginalRoof428=Readonly<{
 atlas:string;tile:string;chunk:string;rows:number;
 mesh:Mesh;stock:BufferGeometry;reserved:BufferGeometry;
 /** These closures must come from the single already-existing published /268 owner. */
 current:()=>boolean; originalReady:()=>boolean; originalActive:()=>boolean;
}>;
export type Timber428Host=Readonly<{
 r:WebGLRenderer;scene:Scene;camera:PerspectiveCamera;source:PreparedOriginalRoof428;
 signal:AbortSignal;
 /** The host must prove exact unaided route, Chase and phase and take fresh Dispatch/Begin authority.
  * A true boolean is not evidence of human input. The ordinary entry checks the actual trusted click. */
 admits:(phase:Phase428)=>boolean;
}>;
const P=[1.2702701091766357,0,0,0,0,2.0056896209716797,0,0,0,0,-1.0000004768371582,-1,0,0,-0.1600000411272049,0] as const;
const same=(x:readonly number[],y:readonly number[])=>x.length===y.length&&x.every((v,i)=>Object.is(v,y[i]));
const exactGL=(g:WebGL2RenderingContext,r:WebGLRenderer,scene:Scene,c:PerspectiveCamera)=>{
 const vp=g.getParameter(g.VIEWPORT);
 const css=r.domElement.getBoundingClientRect();
 return !g.isContextLost()&&g.drawingBufferWidth===1200&&g.drawingBufferHeight===760&&
   r.getPixelRatio()===1&&globalThis.devicePixelRatio===1&&
   vp?.length===4&&vp[0]===0&&vp[1]===0&&vp[2]===1200&&vp[3]===760&&
   css.x===0&&css.y===0&&css.width===1200&&css.height===760&&
   g.getParameter(g.SAMPLES)===4&&g.getParameter(g.ALPHA_BITS)===8&&g.getParameter(g.DEPTH_BITS)===24&&
   g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)===null&&g.getParameter(g.READ_FRAMEBUFFER_BINDING)===null&&
   !g.isEnabled(g.SCISSOR_TEST)&&r.getRenderTarget()===null&&!r.getScissorTest()&&
   r.sortObjects&&!r.xr.enabled&&!r.xr.isPresenting&&!r.shadowMap.enabled&&r.autoClear&&r.autoClearColor&&r.autoClearDepth&&
   r.clippingPlanes.length===0&&!r.localClippingEnabled&&!scene.overrideMaterial&&r.capabilities.logarithmicDepthBuffer&&
   !c.parent&&!c.view&&c.fov===53&&c.zoom===1&&c.aspect===1200/760&&c.far===350000&&c.near===.08&&
   !c.reversedDepth&&c.layers.mask===1&&same(c.projectionMatrix.elements.map(Math.fround),P);
};
const materialFit=(m:ShaderMaterial)=>m.constructor===ShaderMaterial&&m.visible&&m.vertexColors&&m.side===DoubleSide&&
 m.depthWrite&&m.depthTest&&m.colorWrite&&m.depthFunc===LessEqualDepth&&m.blending===NormalBlending&&m.opacity===1&&
 !m.transparent&&!m.alphaHash&&!m.alphaTest&&!m.alphaToCoverage&&!m.polygonOffset&&!m.stencilWrite&&!m.clipping&&
 !m.clippingPlanes?.length&&!m.fog&&!m.lights&&!m.wireframe&&m.forceSinglePass;
const ownerFit=(m:Mesh,scene:Scene)=>m.parent===scene&&m.visible&&m.frustumCulled&&m.layers.mask===1&&m.renderOrder===0&&
 m.matrixAutoUpdate&&m.matrixWorldAutoUpdate&&m.userData.rusticoHarbourRoofTone===true&&
 m.onBeforeRender===Object3D.prototype.onBeforeRender&&m.onAfterRender===Object3D.prototype.onAfterRender&&
 !m.castShadow&&!m.receiveShadow&&same(m.matrix.elements,Q428.M)&&same(m.matrixWorld.elements,Q428.M)&&
 same(m.position.toArray(),[Q428.M[12],0,Q428.M[14]])&&same(m.quaternion.toArray(),[0,0,0,1])&&same(m.scale.toArray(),[1,1,1]);
const next=()=>new Promise<void>(resolve=>setTimeout(resolve,18));

/** Optional finish. Creates nothing on load and only offers an existing opaque row.
 * Before one genuine Begin all paint calls are stock, even if prelinked.
 * An early Begin consumes this request: no late green when crypto/link settle. */
export function createTimber428Lease(x:Timber428Host){
 const {r,scene,camera:c,source:o,signal}=x;
 let phase:'pending'|'ready'|'active'|'retired'='pending',art:ShaderMaterial|undefined,
   check:((p:Phase428)=>boolean)|undefined,unlent:(()=>boolean)|undefined,busy=false,retired=false;
 const gain={value:0};
 const safeDispose=()=>{
  const m=art;if(!m||busy)return;
  art=undefined;try{m.dispose();}catch{/* source remains ordinary */}
 };
 const retire=()=>{retired=true;phase='retired';signal.removeEventListener('abort',retire);safeDispose();};
 if(signal.aborted)retire();else signal.addEventListener('abort',retire,{once:true});
 async function prepare(){
  try{
   if(retired||REVISION!=='187'||!(scene instanceof Scene)||!globalThis.crypto?.subtle||
    o.atlas!==Q428.atlas||o.chunk!==Q428.chunk||o.tile!==Q428.tile||o.rows!==Q428.rowCount||
    o.stock===o.reserved||!ownerFit(o.mesh,scene)||!allows(()=>x.admits('dispatch')&&o.current()&&o.originalReady()))return false;
   const gl=r.getContext(),stock=o.mesh.material;
   if(typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext)||
    !(stock instanceof ShaderMaterial)||!materialFit(stock)||o.mesh.geometry!==o.stock||
    stock.onBeforeRender!==Material.prototype.onBeforeRender||stock.onBeforeCompile!==Material.prototype.onBeforeCompile||
    stock.customProgramCacheKey!==Material.prototype.customProgramCacheKey||Object.keys(stock.uniforms).length!==0||
    Object.keys(stock.defines??{}).length!==0)return false;
   const top=o.mesh,p=o.stock,q=o.reserved,environ=scene.environment,uniforms=stock.uniforms,defines=stock.defines;
   const [old,alt]=[pinBanks(p,'stock'),pinBanks(q,'prepared')];
   if(!old||!alt||!same(old.culling,alt.culling))return false;
   const own=()=>o.mesh===top&&o.stock===p&&o.reserved===q&&o.atlas===Q428.atlas&&o.chunk===Q428.chunk&&
    o.tile===Q428.tile&&o.rows===Q428.rowCount&&top.material===stock&&ownerFit(top,scene)&&o.current();
   const originalNative=cached(r,stock),version=stock.version,vs=stock.vertexShader,fs=stock.fragmentShader,
     direct=r.renderBufferDirect, sortList=r.renderLists.get(scene,0), sortOriginal=sortList.sort, sortDescriptor=Object.getOwnPropertyDescriptor(sortList,'sort');
   if(!originalNative||!sortDescriptor?.configurable||!sortDescriptor.writable||sortDescriptor.value!==sortOriginal)return false;
   const guards=(stage:Phase428)=>!retired&&!signal.aborted&&x.admits(stage)&&r.getContext()===gl&&
    exactGL(gl,r,scene,c)&&own()&&scene.environment===environ&&r.renderBufferDirect===direct&&r.renderLists.get(scene,0)===sortList&&
    stock.version===version&&stock.vertexShader===vs&&stock.fragmentShader===fs&&stock.uniforms===uniforms&&
    Object.keys(uniforms).length===0&&stock.defines===defines&&Object.keys(defines??{}).length===0&&
    materialFit(stock)&&stock.onBeforeRender===Material.prototype.onBeforeRender&&stock.onBeforeCompile===Material.prototype.onBeforeCompile&&
    stock.customProgramCacheKey===Material.prototype.customProgramCacheKey&&
    cached(r,stock)===originalNative&&gl.isProgram(originalNative.program)&&originalNative.isReady()&&
    (stage==='dispatch'?top.geometry===p&&o.originalReady()&&!o.originalActive():
      top.geometry===q&&o.originalActive()&&!o.originalReady());
   const dispatch=()=>phase==='pending'&&guards('dispatch')&&sortList.sort===sortOriginal;
   if(!dispatch())return false;
   const [a,b,k]=await Promise.all([old.attest(),alt.attest(),pinnedAttached(gl,originalNative,'stock')]);
   if(!a||!b||!k||!dispatch()||!old.valid()||!alt.valid())return false;
   const combined=timber428({vertex:vs,fragment:fs},Q428.activeRows);
   if(!combined)return false;
   const m=stock.clone();
   art=m;
   m.vertexShader=combined.vertex;m.fragmentShader=combined.fragment;
   m.uniforms={...uniforms,ruTimberMode:gain};
   m.customProgramCacheKey=()=>stock.customProgramCacheKey()+'|rustico-428-sealed-timber-soft';
   const detached=new Mesh(q,m); // Not added, not rendered; compile only, no new buffers.
   const linked=r.compile(detached,c,scene);
   const candidate=cached(r,m);
   if(linked.size!==1||!linked.has(m)||!candidate||candidate===originalNative||candidate.program===originalNative.program||
    !gl.isProgram(candidate.program)||!dispatch())return false;
   const deadline=performance.now()+4500;
   while(!candidate.isReady()){
    if(!dispatch()||cached(r,m)!==candidate||performance.now()>=deadline)return false;
    await next();
   }
   const mVersion=m.version,mDefines=m.defines,mHooks=[m.customProgramCacheKey,m.onBeforeCompile,m.onBeforeRender]as const;
   if(!(await pinnedAttached(gl,candidate,'art'))||!dispatch()||!old.valid()||!alt.valid()||
    cached(r,m)!==candidate||gain.value!==0)return false;
   const live=(stage:Phase428)=>guards(stage)&&old.valid()&&alt.valid()&&
    art===m&&m.version===mVersion&&m.vertexShader===combined.vertex&&m.fragmentShader===combined.fragment&&
    m.customProgramCacheKey===mHooks[0]&&m.onBeforeCompile===mHooks[1]&&m.onBeforeRender===mHooks[2]&&
    m.uniforms.ruTimberMode===gain&&Object.keys(m.uniforms).length===1&&m.defines===mDefines&&Object.keys(mDefines??{}).length===0&&
    materialFit(m)&&cached(r,m)===candidate&&gl.isProgram(candidate.program)&&candidate.isReady();
   if(!live('dispatch'))return false;
   check=live;unlent=()=>sortList.sort===sortOriginal;phase='ready';return true;
  }catch{return false;}
  finally{if(phase!=='ready'&&phase!=='active')retire();}
 }
 const settled=Promise.resolve().then(prepare);
 function begin(trusted:boolean){
  if(phase!=='ready'||trusted!==true||gain.value!==0||!allows(()=>unlent?.()===true&&check?.('begin')===true)){retire();return false;}
  phase='active';return true;
 }
 // The shared opaque sorter receives only this one scoped material offer.
 function withExactCoownedRow<T>(use:(offer:ExactRowOffer)=>T):T|undefined{
  const m=art,stock=o.mesh.material;
  if(busy)return;
  if(phase!=='active'||!m||gain.value!==0||!(stock instanceof ShaderMaterial)||
     !allows(()=>unlent?.()===true&&check?.('flight')===true)){retire();return;}
  busy=true;gain.value=1;m.uniformsNeedUpdate=true;
  try{
   return use(Object.freeze({role:'Q',mesh:o.mesh,geometry:o.reserved,stock,paint:m,
    readOnlyProof:()=>busy&&phase==='active'&&gain.value===1&&allows(()=>check?.('flight')===true)}));
  }catch(e){retire();throw e;}
  finally{gain.value=0;m.uniformsNeedUpdate=true;busy=false;if(retired)safeDispose();}
 }
 return {
  withExactCoownedRow,
  settled,
  ready:()=>phase==='ready'&&gain.value===0&&allows(()=>unlent?.()===true&&check?.('dispatch')===true),
  begin,dispose:retire,phase:()=>phase,
 };
}
