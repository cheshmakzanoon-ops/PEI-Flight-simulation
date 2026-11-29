import * as T from 'three';
import receipt from './stock-node.json' with {type:'json'};
import nextLon from './stock-plus-one.json' with {type:'json'};
import {northCapeVisitorViewport} from './viewport.ts';

/** Detached proof only. No query route, network, world change or artwork mount. */
const pins=receipt.authority,profile=receipt.profile;
const names=['position','normal','color','uv','topFlag','facadeStyle'] as const;
const {roof:[roofStart,roofEnd],vertices,localRoofBox:bounds}=receipt.scope;
export const NORTH_CAPE_VISITOR_ROOF=Object.freeze({
 tile:pins.tile,ordinal:pins.ordinal,first:roofStart,count:roofEnd-roofStart,
 indices:0,triangles:(roofEnd-roofStart)/3,oldFlatElevation:receipt.scope.flats[0],
 borrowedDraws:1,newDraws:0,newTriangles:0,newTextureBytes:0,
});
export const VISITOR_PAINT_LINEAR=Object.freeze([.218,.068,.059] as const);
export const isVisitorRoofVertex=(i:number)=>Number.isInteger(i)&&i>=roofStart&&i<roofEnd;
const name='ncVisitorSteelLive';
const metalPatch=/* glsl */`
flat in int ncVisitorSteelRole;
uniform float ncVisitorSteelLive;
vec3 ncVisitorFinish(vec3 oldShade, vec3 base, vec3 N, vec3 worldPoint){
 const vec3 luma = vec3(.2126,.7152,.0722);
 // Preserve the old shader's filtered brightness modulation, not old grey tint.
 float prior = clamp(dot(oldShade,luma)/max(dot(base,luma),.01),.86,1.02);
 vec2 p = worldPoint.xz - vec2(-61094.,-61951.);
 float tone = .986 + .016*cos(.283*p.x+.219*p.y) + .011*cos(-.127*p.x+.316*p.y+1.74);
 vec3 coated = vec3(${VISITOR_PAINT_LINEAR.join(',')}) * (prior*tone);
 // Low, broad dielectric sheen over a pigmented finish. No metal flares,
 // invented panel lines, authentic measured roughness or directional seam.
 vec3 V = normalize(cameraPosition-worldPoint);
 float grazing = pow(1.-clamp(dot(N,V),0.,1.),4.);
 return mix(coated,vec3(.40,.44,.46),.013+.033*grazing);
}
`;
const roleDecl='varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;';
const vertexUse='facade=facadeStyle;gl_Position=';
const shadeUse='\n c*=.61+.51*k;';
const gate='if(ncVisitorSteelRole==1&&roof>.5&&ncVisitorSteelLive==1.)';
function patch(v:string,f:string){
 const once=(t:string,k:string)=>t.split(k).length===2;
 if(!once(v,roleDecl)||!once(f,roleDecl)||!once(v,vertexUse)||!once(f,shadeUse)||v.includes(name)||f.includes(name))return;
 return {
  v:v.replace(roleDecl,roleDecl+'\n flat out int ncVisitorSteelRole;')
     .replace(vertexUse,`facade=facadeStyle;ncVisitorSteelRole=(gl_VertexID>=${roofStart}&&gl_VertexID<${roofEnd})?1:0;gl_Position=`),
  f:f.replace(roleDecl,roleDecl+'\n'+metalPatch)
     .replace(shadeUse,`\n ${gate}c=ncVisitorFinish(c,tint,n,wp);`+shadeUse),
 };
}
const digest=async(b:BufferSource)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),
 x=>x.toString(16).padStart(2,'0')).join('');
const concrete=(a:T.BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength).slice();
const encode=(s:string)=>new TextEncoder().encode(s);
const same=(v:ArrayLike<number>,q:readonly number[])=>v.length===q.length&&q.every((n,i)=>v[i]===n);
const shape=(g:T.BufferGeometry)=>!g.index&&!g.indirect&&g.groups.length===0&&
 g.drawRange.start===0&&g.drawRange.count===Infinity&&!Object.keys(g.morphAttributes).length;
function shaderState(m:T.ShaderMaterial){
 return [m.side,m.blending,m.transparent,m.depthFunc,m.depthWrite,m.depthTest,m.colorWrite,m.polygonOffset,
  m.polygonOffsetFactor,m.polygonOffsetUnits,m.stencilWrite,m.alphaTest,m.alphaToCoverage,m.alphaHash,m.opacity,m.visible,
  m.wireframe,m.forceSinglePass,m.vertexColors,m.lights,m.fog,m.toneMapped,m.dithering,m.glslVersion,m.premultipliedAlpha,
  m.clipping,m.clippingPlanes,m.clipIntersection,m.clipShadows,m.uniformsGroups.length,m.onBeforeCompile,m.customProgramCacheKey,
  ...Object.entries(m.extensions).sort().flat()] as const;
}
const matchedState=(m:T.ShaderMaterial,expected:ReturnType<typeof shaderState>)=>{
 const actual=shaderState(m);return actual.length===expected.length&&actual.every((p,i)=>p===expected[i]);
};
const stockStyle=shaderState(new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide}));
function stockMat(m:T.ShaderMaterial){
 return Object.getPrototypeOf(m)===T.ShaderMaterial.prototype&&matchedState(m,stockStyle)&&
  Object.keys(m.defines).length===0&&Object.keys(m.uniforms).length===0;
}
export type VisitorInput=Readonly<{
 enabled:boolean;scene:T.Scene;mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;wire:ArrayBuffer;
 tile:string;offset:number;rows:number;atlas:string;current:()=>boolean;signal?:AbortSignal
}>;
export type VisitorFrame=Readonly<{
 /** A held native program proof, never just a cold material or a simulated ready flag. */
 ready:()=>boolean;mode:'stock'|'coat'|'variant-zero';route:string;chase:boolean;
 renderer:T.WebGLRenderer;scene:T.Scene;camera:T.PerspectiveCamera
}>;
export type VisitorDrawResult=Readonly<{substitutions:0|1;matches:number;condition:'stock'|'ready'|'duplicate-after-submit'|'delegate-replaced'}>;
const stockResult=Object.freeze({substitutions:0,matches:0,condition:'stock'} as const);
function rendererOK(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,ctx:WebGL2RenderingContext,viewport:ReturnType<typeof northCapeVisitorViewport>){
 const caps=r.capabilities;
 return r.getContext()===ctx&&!ctx.isContextLost()&&caps.isWebGL2&&caps.logarithmicDepthBuffer&&!caps.reversedDepthBuffer&&
  ctx.getContextAttributes()?.antialias===true&&ctx.getContextAttributes()?.depth===true&&
  ctx.getParameter(ctx.SAMPLES)===4&&ctx.getParameter(ctx.FRAMEBUFFER_BINDING)===null&&
  r.getRenderTarget()===null&&
  !r.getScissorTest()&&!r.xr.enabled&&!r.xr.isPresenting&&!r.shadowMap.enabled&&r.autoClear&&r.autoClearDepth&&r.autoClearColor&&r.sortObjects&&
  !r.localClippingEnabled&&!r.clippingPlanes.length&&r.outputColorSpace===T.SRGBColorSpace&&
  r.toneMapping===T.ACESFilmicToneMapping&&r.toneMappingExposure===1&&
  !s.overrideMaterial&&s.visible&&c.isPerspectiveCamera&&c.layers.mask===1&&!c.reversedDepth&&
  c.matrixWorldInverse.elements.every(Number.isFinite)&&viewport(r,c,ctx);
}
export async function prepareNorthCapeVisitorSteel(q:VisitorInput){
 try{
  if(!q.enabled||T.REVISION!=='187'||!globalThis.crypto?.subtle||q.signal?.aborted||
     q.tile!==pins.tile||q.rows!==pins.rows||q.offset!==pins.range[0]||q.wire.byteLength!==pins.range[1]||
     q.atlas!==pins.packSHA||!q.current())return;
  const {mesh}=q,g=mesh.geometry,stock=mesh.material;
  if(!stockMat(stock)||!shape(g)||Object.keys(g.attributes).length!==names.length||mesh.parent!==q.scene||
     !mesh.visible||mesh.children.length||mesh.layers.mask!==1||!mesh.matrixAutoUpdate||!mesh.matrixWorldAutoUpdate||
     mesh.renderOrder!==0||!mesh.frustumCulled||mesh.castShadow||mesh.receiveShadow||!g.boundingSphere)return;
  const [x,y,z]=mesh.position.toArray(),orig=[x,y,z],accept= [profile,nextLon.profile].find(p=>same(orig,p.origin));
  if(!accept||!same(mesh.quaternion.toArray(),[0,0,0,1])||!same(mesh.scale.toArray(),[1,1,1]))return;
  const matrix=new T.Matrix4().makeTranslation(x,y,z).elements;
  const sphere=g.boundingSphere;
  if(!same([...sphere.center.toArray(),sphere.radius],accept.sphere))return;
  const bbox=g.boundingBox,localMatrix=mesh.matrix,worldMatrix=mesh.matrixWorld;
  const before=mesh.onBeforeRender,after=mesh.onAfterRender;
  if(before!==T.Object3D.prototype.onBeforeRender||after!==T.Object3D.prototype.onAfterRender)return;
  const VS=stock.vertexShader,FS=stock.fragmentShader,version=stock.version,style=shaderState(stock);
  const attrs=names.map(k=>{
   const a=g.getAttribute(k),[ctype,width,normal]=receipt.scope.shaderShape[k];
   if(!(a instanceof T.BufferAttribute)||a.array.constructor.name!==ctype||a.itemSize!==width||a.count!==vertices||
      a.normalized!==normal||a.gpuType!==T.FloatType)return;
   const {array,version,itemSize,normalized,count,gpuType}=a;
   return {k,a,check:()=>g.getAttribute(k)===a&&a.array===array&&a.version===version&&a.itemSize===itemSize&&
    a.normalized===normalized&&a.count===count&&a.gpuType===gpuType};
  });
  if(attrs.some(a=>!a))return;
  let retired=false,gone=false,released=false,armed=false;
  const sourceStill=()=>!q.signal?.aborted&&!gone&&q.current()&&mesh.parent===q.scene&&mesh.visible&&
   mesh.layers.mask===1&&mesh.matrixAutoUpdate&&mesh.matrixWorldAutoUpdate&&mesh.renderOrder===0&&
   mesh.frustumCulled&&!mesh.castShadow&&!mesh.receiveShadow&&!mesh.children.length&&
   mesh.material===stock&&mesh.geometry===g&&mesh.matrix===localMatrix&&mesh.matrixWorld===worldMatrix&&
   same(localMatrix.elements,matrix)&&same(worldMatrix.elements,matrix)&&
   same(mesh.position.toArray(),orig)&&same(mesh.quaternion.toArray(),[0,0,0,1])&&same(mesh.scale.toArray(),[1,1,1])&&
   mesh.onBeforeRender===before&&mesh.onAfterRender===after&&g.boundingSphere===sphere&&g.boundingBox===bbox&&
   same([...sphere.center.toArray(),sphere.radius],accept.sphere)&&shape(g)&&Object.keys(g.attributes).length===names.length&&
   stockMat(stock)&&stock.version===version&&matchedState(stock,style)&&stock.vertexShader===VS&&stock.fragmentShader===FS&&
   attrs.every(a=>a?.check()===true);
  // Bound known buffer lengths, then digest snapshots only during setup.
  const hashes=await Promise.all([digest(q.wire.slice(0)),digest(encode(VS)),digest(encode(FS)),
   ...attrs.map(a=>digest(concrete(a!.a)))]);
  if(!sourceStill()||hashes[0]!==pins.wireSHA||hashes[1]!==receipt.shaders.vertex||hashes[2]!==receipt.shaders.fragment||
     attrs.some((a,i)=>hashes[3+i]!==accept.whole[a!.k]))return;
  const bits=g.getAttribute('topFlag');
  for(let i=receipt.scope.span[0];i<roofEnd;i++)if(bits.getX(i)!==Number(isVisitorRoofVertex(i)))return;
  const part=patch(VS,FS);if(!part)return;
  // This exact stock material has zero uniform/texture inputs, so clone only
  // after qualifying that fact. The original material/source stays untouched.
  const candidate=stock.clone(),gain={value:1};
  candidate.vertexShader=part.v;candidate.fragmentShader=part.f;
  candidate.uniforms={[name]:gain};
  const candidateStyle=shaderState(candidate),candidateVersion=candidate.version;
  const current=()=>{
   if(retired)return false;
   try{
    if(sourceStill()&&candidate.vertexShader===part.v&&candidate.fragmentShader===part.f&&
       candidate.version===candidateVersion&&matchedState(candidate,candidateStyle)&&
       Object.keys(candidate.uniforms).length===1&&candidate.uniforms[name]===gain&&Object.keys(candidate.defines).length===0)return true;
   }catch{/** A foreign observer is a refusal. */}
   retired=true;return false;
  };
  const drop=()=>{gone=true;};
  g.addEventListener('dispose',drop);stock.addEventListener('dispose',drop);candidate.addEventListener('dispose',drop);
  const viewport=northCapeVisitorViewport(),vp=new T.Matrix4(),frustum=new T.Frustum(),
   roofBox=new T.Box3(new T.Vector3(bounds[0]+x,bounds[1]+y,bounds[2]+z),
    new T.Vector3(bounds[3]+x,bounds[4]+y,bounds[5]+z));
  const prove=(r:T.WebGLRenderer,s:T.Scene,c:T.PerspectiveCamera,gl:WebGL2RenderingContext,ready:()=>boolean)=>{
   try{return current()&&rendererOK(r,s,c,gl,viewport)&&ready()===true;}
   catch{return false;}
  };
  return Object.freeze({
   // Borrow only for a detached compile probe; caller does not add it to the
   // live world. Geometry belongs to stock and must never be disposed here.
   makeLinkProbe:()=>{
    if(!current())return;
    const m=new T.Mesh(g,candidate),probe=new T.Group();
    m.position.copy(mesh.position);probe.add(m);return probe;
   },
   profile:accept.name,stock,material:candidate,disposed:()=>gone,current,
   draw(frame:VisitorFrame,draw:()=>void):VisitorDrawResult{
    const {renderer:r,scene:s,camera:c,ready,mode}=frame;
    if(armed||s!==q.scene||frame.route!=='northcape-light-low'||!frame.chase||
       mode!=='coat'&&mode!=='variant-zero'){draw();return stockResult;}
    let ctx:ReturnType<T.WebGLRenderer['getContext']>|undefined;
    try{ctx=r.getContext();}catch{/** Out-of-contract renderer. */}
    if(!ctx||!('drawBuffers' in ctx)||typeof ctx.drawBuffers!=='function'||!prove(r,s,c,ctx,ready)){draw();return stockResult;}
    const gl=ctx;
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
    if(!frustum.intersectsBox(roofBox)){draw();return stockResult;}
    const prior=r.renderBufferDirect;let selected:0|1=0,matches=0,replaced=false;
    const wrapper:typeof prior=(...args)=>{
     const [cam,sc,geo,mat,owner,group]=args;
     if(r.renderBufferDirect!==wrapper){replaced=true;prior.call(r,...args);return;}
     // Be nested inside the real lighthouse's paint callback. Its existing
     // direct still owns the next step, including its literal pointer check
     // at both original solid/pane submissions. Do not weaken its fence.
     r.renderBufferDirect=prior;
     try{
      if(!replaced&&cam===c&&sc===s&&geo===g&&mat===stock&&owner===mesh&&group===null&&
         prove(r,s,c,gl,ready)){
       matches++;
       if(!selected){selected=1;prior.call(r,cam,sc,geo,candidate,owner,group);return;}
      }
      prior.call(r,...args);
     }finally{
      if(r.renderBufferDirect===prior)r.renderBufferDirect=wrapper;
      else replaced=true;
     }
    };
    armed=true;gain.value=mode==='coat'?1:0;candidate.uniformsNeedUpdate=true;
    r.renderBufferDirect=wrapper;
    try{draw();}
    finally{
     if(r.renderBufferDirect===wrapper)r.renderBufferDirect=prior;
     else replaced=true;
     armed=false;gain.value=1;candidate.uniformsNeedUpdate=true;
    }
    return {substitutions:selected,matches,condition:replaced?'delegate-replaced':matches>1?'duplicate-after-submit':selected?'ready':'stock'};
   },
   dispose(){
    if(released)return;released=true;gone=true;retired=true;
    g.removeEventListener('dispose',drop);stock.removeEventListener('dispose',drop);candidate.removeEventListener('dispose',drop);candidate.dispose();
   }
  });
 }catch{return;}
}
