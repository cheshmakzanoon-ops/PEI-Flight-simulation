import * as T from 'three';
import {bridgePaintRevision} from './bridge-paint-revisions.ts';
import {OCEAN_Y} from '../sim/terrain.ts';
import {BORDEN_COAST_CELL_BOX} from './borden-coast-cell.ts';
import {waterShadowAperture} from './water-shadow-aperture.ts';

const source=Object.freeze({
 bytes:17335, width:8192, height:256,
 sha:'0a07827c2cf215072efcdc3670d1215b24f86b0c5f42d545345c79ef0f7e6b48',
 du:[.6546088985788066,-.755967717499525] as const,
 dv:[.755967717499525,.6546088985788066] as const,
 lo:[-59202,-11225] as const,span:[12919,349] as const,
 sun:[-.5988930707832083,.7386347872992903,-.3094280865713243] as const
});
export const BRIDGE_SUN_LIMITS=Object.freeze({bytes:source.bytes,texture:[source.width,source.height] as const,radius:6200,altitude:3900});
const corners=[0,1,2,3].map(j=>{
 const u=source.lo[0]+(j&1?source.span[0]:0),v=source.lo[1]+(j&2?source.span[1]:0);
 return [u*source.du[0]+v*source.dv[0],u*source.du[1]+v*source.dv[1]];
});
const expanded=[0,1,3,2].map(j=>{
 const g=.30,u=source.lo[0]+(j&1?source.span[0]+g:-g),v=source.lo[1]+(j&2?source.span[1]+g:-g);
 return [u*source.du[0]+v*source.dv[0],u*source.du[1]+v*source.dv[1]] as const;
});
const west=Math.min(...corners.map(p=>p[0])),east=Math.max(...corners.map(p=>p[0]));
const north=Math.min(...corners.map(p=>p[1])),south=Math.max(...corners.map(p=>p[1]));
const at=(a:number,b:number)=>a.toFixed(16)+','+b.toFixed(16);
const datum=(p:T.Vector3)=>p.toArray().every((v,i)=>Number.isFinite(v)&&Math.abs(v-source.sun[i])<1e-12);
const fkey=['uniform float sourisWaterTie;',' if(shore>=0.){',' c+=vec3(.72,.61,.41)*glitter*(.32+.35*fade);',' c=mix(c,vec3(.49,.58,.56),foam);'];
const worldPos='vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;vuv=uv;gl_Position=projectionMatrix*viewMatrix*w;';
export function bridgeSunWaterFragment(stock:string){
 const [decl,dry,direct,finish]=fkey;
 if(stock.includes('confederationSunMask')||fkey.some(k=>stock.split(k).length!==2)||
    !stock.includes('#include <logdepthbuf_fragment>')||!stock.includes('vec3 eye=cameraPosition-p;float dist=length(eye)'))return;
 return stock.replace(decl,decl+'uniform sampler2D confederationSunMask;uniform float confederationSunEnabled;')
  .replace(dry,`
   vec2 bsuv=vec2(dot(q,vec2(${at(...source.du)})),dot(q,vec2(${at(...source.dv)})));
   bsuv=(bsuv-vec2(${at(...source.lo)}))/vec2(${at(...source.span)});
   vec2 bsdx=dFdx(bsuv),bsdy=dFdy(bsuv);
   float measuredBridgeLight=0.;
   if(confederationSunEnabled>.5&&all(greaterThan(bsuv,vec2(0.)))&&all(lessThan(bsuv,vec2(1.)))){
    measuredBridgeLight=textureGrad(confederationSunMask,bsuv,bsdx,bsdy).r*
     (1.-smoothstep(4700.,6250.,dist));
   }
  `+dry)
  .replace(direct,`
   // Keep the sky reflection and surface normals; only subtract the blocked
   // direct sun and a bounded fraction of the water's own light.
   deep*=1.-.32*measuredBridgeLight;
   c=mix(deep,reflection,fres)*(1.+.38*(n.x+.45*n.y));
   c+=vec3(.72,.61,.41)*glitter*(.32+.35*fade)*(1.-measuredBridgeLight);
  `)
  .replace(finish,finish+'\n if(measuredBridgeLight<=0.)discard;');
}
export function bridgeSunNear(p:T.Vector3){
 if(!Number.isFinite(p.x+p.y+p.z)||p.y<=OCEAN_Y||p.y>BRIDGE_SUN_LIMITS.altitude)return false;
 const u=p.x*source.du[0]+p.z*source.du[1]-source.lo[0],v=p.x*source.dv[0]+p.z*source.dv[1]-source.lo[1];
 const ou=Math.max(-u,0,u-source.span[0]),ov=Math.max(-v,0,v-source.span[1]);
 return ou*ou+ov*ov<BRIDGE_SUN_LIMITS.radius**2;
}
export function bridgeSunReceiverGeometry(ocean:T.PlaneGeometry){
 if(ocean.parameters.width!==650000||ocean.parameters.height!==650000||ocean.parameters.widthSegments!==160||
    ocean.parameters.heightSegments!==160||ocean.index?.count!==160*160*6||ocean.groups.length||
    ocean.indirect||Object.keys(ocean.morphAttributes).length||ocean.drawRange.start!==0||ocean.drawRange.count!==Infinity)return;
 const p=ocean.getAttribute('position'),uv=ocean.getAttribute('uv'),index=ocean.index;
 if(!(p instanceof T.BufferAttribute)||!(uv instanceof T.BufferAttribute)||p.normalized||uv.normalized||
    !(p.array instanceof Float32Array)||!(uv.array instanceof Float32Array)||
    !(index.array instanceof Uint16Array)||p.count!==161*161||uv.count!==p.count||p.itemSize!==3||uv.itemSize!==2)return;
 const ii:number[]=[];
 for(let t=0;t<index.count;t+=3){
  const a=index.getX(t),b=index.getX(t+1),c=index.getX(t+2);
  if(Math.min(p.getX(a),p.getX(b),p.getX(c))>east||Math.max(p.getX(a),p.getX(b),p.getX(c))<west||
     -Math.max(p.getY(a),p.getY(b),p.getY(c))>south||-Math.min(p.getY(a),p.getY(b),p.getY(c))<north)continue;
  for(const i of [a,b,c]){
   if(p.getZ(i)!==0||!Number.isFinite(p.getX(i)+p.getY(i)+uv.getX(i)+uv.getY(i)))return;
   ii.push(i);
  }
 }
 if(ii.length===0||ii.length>120)return;
 const patch=new T.BufferGeometry();
 // The actual original ocean has uploaded these exact attributes before
 // the adjoint draw. Only the 72 reused indices are a new WebGL buffer.
 patch.setAttribute('position',p);patch.setAttribute('uv',uv);
 patch.setIndex(ii);
 return patch;
}

export async function loadConfederationSun(url=new URL('./confederation-sun.v1.u8.gz',import.meta.url).href,request=fetch){
 try{
  if(!globalThis.crypto?.subtle||typeof DecompressionStream!=='function')return;
  const r=await request(url);
  if(!r.ok||!r.body)return;
  const reader=r.body.getReader(),b=new Uint8Array(source.bytes);
  let used=0,complete=false;
  try{
   for(;;){
    const next=await reader.read();
    if(next.done){complete=true;break;}
    if(used+next.value.length>b.length)return;
    b.set(next.value,used);used+=next.value.length;
   }
  }finally{if(!complete)await reader.cancel().catch(()=>{});reader.releaseLock();}
  if(used!==b.length)return;
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
  if(sha!==source.sha)return;
  const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'));
  const raw=new Uint8Array(await new Response(stream).arrayBuffer());
  if(raw.length!==source.width*source.height)return;
  return raw;
 }catch{return;}
}

type Ocean=T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
/** Keep the launch to the independently replayed unmodified Standard ocean. */
export async function bridgeSunStandardWater(m:T.ShaderMaterial){
 try{
  if(Object.keys(m.defines).length||!globalThis.crypto?.subtle)return false;
  const sources=[m.vertexShader,m.fragmentShader],encoder=new TextEncoder();
  const sum=await Promise.all(sources.map(async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(x))),v=>v.toString(16).padStart(2,'0')).join('')));
  return sum[0]==='a71f9476607f8cb5313693f8558281963fdffa6ec6cbc0c8591010505eba9496'&&
   sum[1]==='80f33170de0baf3fc548e494c3138387a84b47830ec84bf046d148b42df3c1a5'&&
   m.vertexShader===sources[0]&&m.fragmentShader===sources[1]&&!Object.keys(m.defines).length;
 }catch{return false;}
}
function oceanSeat(o:Ocean,scene:T.Scene){
 const m=o.material;
 return o.parent===scene&&o.visible&&o.renderOrder===0&&o.layers.mask===1&&o.frustumCulled&&
  o.matrixAutoUpdate&&o.matrixWorldAutoUpdate&&o.position.x===0&&o.position.y===OCEAN_Y&&o.position.z===0&&
  o.rotation.x===-Math.PI/2&&!o.rotation.y&&!o.rotation.z&&o.scale.x===1&&o.scale.y===1&&o.scale.z===1&&
  o.geometry instanceof T.PlaneGeometry&&m instanceof T.ShaderMaterial&&m.visible&&m.side===T.FrontSide&&
  m.depthWrite&&m.depthTest&&m.colorWrite&&m.depthFunc===T.LessEqualDepth&&!m.transparent&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&
  m.blending===T.NormalBlending&&m.opacity===1&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
  m.onBeforeRender===T.Material.prototype.onBeforeRender&&m.customProgramCacheKey===T.Material.prototype.customProgramCacheKey&&
  !m.stencilWrite&&!m.polygonOffset&&!m.clipping&&!m.clippingPlanes&&!m.wireframe&&m.vertexShader.includes(worldPos)&&
  m.vertexShader.includes('#include <logdepthbuf_vertex>')&&m.uniforms.coverMap?.value instanceof T.DataTexture;
}
export function createConfederationSun(scene:T.Scene,r:T.WebGLRenderer,ocean:Ocean,bridge:T.Group,sun:T.Vector3,raw:Uint8Array){
 if(T.REVISION!=='187'||r.capabilities.maxTextureSize<source.width||!r.capabilities.logarithmicDepthBuffer||
    !oceanSeat(ocean,scene)||!datum(sun)||bridge.parent!==scene||bridgePaintRevision(bridge.children)!=='measured'||
    raw.length!==source.width*source.height)return;
 const original=ocean.material,geometry=ocean.geometry,body=original.fragmentShader,combined=bridgeSunWaterFragment(body);
 if(!combined)return;
 const receiver=bridgeSunReceiverGeometry(geometry);if(!receiver)return;
 const detachReceiver=()=>{receiver.deleteAttribute('position');receiver.deleteAttribute('uv');receiver.dispose();};
 const mask=new T.DataTexture(raw,source.width,source.height,T.RedFormat,T.UnsignedByteType);
 mask.generateMipmaps=true;mask.minFilter=T.LinearMipmapLinearFilter;mask.magFilter=T.LinearFilter;
 mask.colorSpace=T.NoColorSpace;mask.needsUpdate=true;
 const allow={value:0},newMaterial=new T.ShaderMaterial({vertexShader:original.vertexShader,fragmentShader:combined,
  uniforms:{...original.uniforms,confederationSunMask:{value:mask},confederationSunEnabled:allow},
  defines:{...original.defines},depthTest:true,depthWrite:false,depthFunc:T.EqualDepth,toneMapped:original.toneMapped});
 newMaterial.allowOverride=false;
 const shell=new T.Mesh(receiver,newMaterial);
 shell.name='Confederation Bridge direct sun over water';
 shell.visible=false;shell.matrixWorldAutoUpdate=false;
 const originalUniforms=original.uniforms,originalVersion=original.version,context=r.getContext(),native=r.renderBufferDirect;
 const owners=bridge.children.slice(),stockVertex=original.vertexShader,baseUniformSlots=Object.entries(originalUniforms);
 const bridgeMatrix=bridge.matrixWorld.elements.slice();
 const meshPins=owners.map(o=>{
  const m=o as T.Mesh,geometry=m.geometry,index=geometry.index;
  const stamps=Object.entries(geometry.attributes).map(([name,a])=>[name,a,a.array,(a as T.BufferAttribute).version] as const);
  const inst=m instanceof T.InstancedMesh?m:undefined,instance=inst?.instanceMatrix;
  return {m,geometry,matrix:m.matrixWorld.elements.slice(),stamps,visible:m.visible,index,indexArray:index?.array,indexVersion:index?.version,
   inst,instance,instanceArray:instance?.array,instanceVersion:instance?.version,count:inst?.count};
 });
 const bridgeStill=()=>bridge.matrixWorld.elements.every((x,i)=>x===bridgeMatrix[i])&&meshPins.every(o=>
  o.m.geometry===o.geometry&&o.m.visible===o.visible&&o.geometry.index===o.index&&o.index?.array===o.indexArray&&o.index?.version===o.indexVersion&&
  o.geometry.drawRange.start===0&&o.geometry.drawRange.count===Infinity&&o.inst?.instanceMatrix===o.instance&&o.inst?.count===o.count&&
  o.instance?.array===o.instanceArray&&o.instance?.version===o.instanceVersion&&
  o.m.matrixWorld.elements.every((x,i)=>x===o.matrix[i])&&
  o.stamps.every(([name,a,b,version])=>o.geometry.getAttribute(name)===a&&a.array===b&&(a as T.BufferAttribute).version===version));
 const stockBefore=ocean.onBeforeRender,stockAfter=ocean.onAfterRender;
 const glProfile=context.getContextAttributes();
 if(!glProfile?.antialias||!glProfile.depth||context.getParameter(context.SAMPLES)!==4||context.getParameter(context.DEPTH_BITS)<24){
  detachReceiver();newMaterial.dispose();mask.dispose();return;
 }
 const stockDefines=original.defines,defineSlots=Object.entries(stockDefines),stockPrecision=original.precision,stockGLSL=original.glslVersion;
 const stockCompile=original.onBeforeCompile,stockCache=original.customProgramCacheKey,stockMatBefore=original.onBeforeRender;
 const pp=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),ii=geometry.index!;
 const pa=pp.array,ua=uv.array,ia=ii.array;
 const I=receiver.index!;const sum=new Set<number>();for(let i=0;i<I.count;i++)sum.add(I.getX(i));
 const sourcePositions=[...sum].map(i=>[i,pa[i*3],pa[i*3+1],pa[i*3+2],ua[i*2],ua[i*2+1]] as const);
 const nearGeometry=()=>sourcePositions.every(([i,x,y,z,u,v])=>pa[i*3]===x&&pa[i*3+1]===y&&pa[i*3+2]===z&&ua[i*2]===u&&ua[i*2+1]===v);
 const pv=(pp as T.BufferAttribute).version,uvv=(uv as T.BufferAttribute).version,iv=ii.version;
 const ocWorld=ocean.matrixWorld.elements.slice(),sceneWorld=scene.matrixWorld.elements.slice();
 const [a,b,c,d]=BORDEN_COAST_CELL_BOX;
 const bordenAperture=new T.Box3(new T.Vector3(a-4,-4,b-4),new T.Vector3(c+4,55,d+4));
 const display=new T.Vector4(),drawing=new T.Vector2(),previousScissor=new T.Vector4();
 const target=(renderer:T.WebGLRenderer)=>{
  renderer.getCurrentViewport(display);renderer.getDrawingBufferSize(drawing);
  return !renderer.getScissorTest()&&display.x===0&&display.y===0&&display.z===drawing.x&&display.w===drawing.y;
 };
 const aperture=new T.Box3(new T.Vector3(west,OCEAN_Y-.001,north),new T.Vector3(east,OCEAN_Y+.001,south));
 const frustum=new T.Frustum(),cameraPV=new T.Matrix4();
 let seated:typeof native|undefined,dead=false,count=0;
 const clear=()=>{allow.value=0;if(seated&&r.renderBufferDirect===seated)r.renderBufferDirect=native;seated=undefined;};
 const steady=()=>!dead&&bridge.parent===scene&&bridge.visible&&bridge.children.length===owners.length&&
  owners.every((o,i)=>bridge.children[i]===o)&&bridgeStill()&&ocean.geometry===geometry&&ocean.material===original&&
  original.vertexShader===stockVertex&&original.fragmentShader===body&&original.uniforms===originalUniforms&&original.version===originalVersion&&
  original.glslVersion===stockGLSL&&original.precision===stockPrecision&&original.onBeforeCompile===stockCompile&&
  original.customProgramCacheKey===stockCache&&original.onBeforeRender===stockMatBefore&&
  original.defines===stockDefines&&Object.keys(stockDefines).length===defineSlots.length&&defineSlots.every(([k,v])=>stockDefines[k]===v)&&
  geometry.getAttribute('position')===pp&&geometry.getAttribute('uv')===uv&&geometry.index===ii&&pp.array===pa&&uv.array===ua&&ii.array===ia&&
  (pp as T.BufferAttribute).version===pv&&(uv as T.BufferAttribute).version===uvv&&ii.version===iv&&
  nearGeometry()&&geometry.drawRange.start===0&&geometry.drawRange.count===Infinity&&!geometry.groups.length&&!geometry.indirect&&!Object.keys(geometry.morphAttributes).length&&
  ocean.matrixWorld.elements.every((x,i)=>x===ocWorld[i])&&scene.matrixWorld.elements.every((x,i)=>x===sceneWorld[i])&&
  ocean.onBeforeRender===stockBefore&&ocean.onAfterRender===stockAfter&&baseUniformSlots.every(([k,v])=>originalUniforms[k]===v)&&
  oceanSeat(ocean,scene)&&datum(sun)&&!scene.overrideMaterial&&r.getContext()===context&&!context.isContextLost()&&
  !r.xr.isPresenting&&!r.shadowMap.enabled&&!r.clippingPlanes.length&&!r.localClippingEnabled&&r.sortObjects&&r.autoClear&&r.autoClearColor&&r.autoClearDepth&&
  r.getRenderTarget()===null&&shell.parent===null;
 const visible=(c:T.PerspectiveCamera)=>{
  cameraPV.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
  frustum.setFromProjectionMatrix(cameraPV,T.WebGLCoordinateSystem);
  return frustum.intersectsBox(aperture)&&!frustum.intersectsBox(bordenAperture);
 };
 return {mesh:shell,get submissions(){return count;},begin(camera:T.PerspectiveCamera){
  if(seated){clear();return;}
  if(r.renderBufferDirect!==native||!steady()||camera.reversedDepth||camera.layers.mask!==1||!bridgeSunNear(camera.position))return;
  camera.updateWorldMatrix(true,false);
  if(!visible(camera))return;
  let frame=-1;
  const wrapped:typeof native=function(this:T.WebGLRenderer,...a){
   // The complete original water draw remains untouched. Insert immediately
   // after it, before the next stock opaque or transparent producer.
   const result=native.apply(this,a);
   const [activeCamera,activeScene,g,m,o,group]=a;
   if(this!==r||activeCamera!==camera||activeScene!==scene||o!==ocean||g!==geometry||m!==original||
      group!==null||r.renderBufferDirect!==wrapped||r.info.render.frame===frame||!steady()||!target(r)||!bridgeSunNear(camera.position)||!visible(camera))return result;
   const list=r.renderLists.get(scene,0);
   const water=list.opaque.filter(q=>q.object===ocean);
   if(water.length!==1||water[0].material!==original||water[0].geometry!==geometry||
      water[0].group!==null||list.transmissive.some(q=>q.object===ocean)||
      list.transparent.some(q=>q.object===ocean))return result;
   frame=r.info.render.frame;
   shell.matrixWorld.copy(ocean.matrixWorld);
   shell.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,shell.matrixWorld);
   shell.normalMatrix.getNormalMatrix(shell.modelViewMatrix);
   // Expand in metres before projection as well as in screen pixels to
   // cover the live float32 arithmetic. Very low or unusual views stay full.
   const ratio=r.getPixelRatio();
   const crop=camera.position.y>=22&&ratio<=1.5&&drawing.x<=4096&&drawing.y<=2160?
    waterShadowAperture(expanded,OCEAN_Y,cameraPV,drawing.x,drawing.y,5):undefined;
   const use=!!crop&&crop.z>0&&crop.w>0&&crop.z*crop.w<.86*drawing.x*drawing.y;
   const prior=r.getScissorTest();let failure=false,changedScissor=false;
   allow.value=1;
   try{
    if(use){r.getScissor(previousScissor);changedScissor=true;r.setScissor(crop.clone().multiplyScalar(1/ratio));r.setScissorTest(true);}
    native.call(r,camera,scene,receiver,newMaterial,shell,a[5]);count++;
   }
   catch{failure=true;dead=true;}
   finally{if(changedScissor){r.setScissorTest(prior);r.setScissor(previousScissor);}allow.value=0;}
   if(failure){
    clear();
    // The adjoint does not write depth. If it touched any colour before
    // failing, replay just the original water draw, with the stock scissor.
    if(!context.isContextLost())try{native.apply(r,a);}catch{/* The renderer is already failing. */}
   }
   return result;
  };
  seated=wrapped;r.renderBufferDirect=wrapped;
  return ()=>{if(seated===wrapped)clear();};
 },dispose(){clear();dead=true;detachReceiver();newMaterial.dispose();mask.dispose();}};
}
