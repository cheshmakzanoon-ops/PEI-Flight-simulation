/**
 * Detached North Cape optic. Not loaded or mounted by a product controller.
 * Original transform, sorted meshes, daylight, texture input, and alpha stay.
 */
import * as T from 'three';

const anchorXs=[-61171.94124825946,-61171.941248259456] as const;
const anchorZ=-61997.00112926205,baseY=5.209488561540124;
const bounds=[anchorXs[0]-5,anchorZ-5,anchorXs[0]+17.5,anchorZ+10.1] as const;
const terrainHash='661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d';
const coverHash='46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863';
const coverDecoded='e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9';
const fieldHash='72ddadb75171337d9fbbad61df7d30f9e4423c79f041be9d87c3a4d3efbb86a6';
const casterHash='432fa94f6ec9ed9909a7d21abc270cb42d4dfca25c078bfa06693dceca4c1545';
const normalZ=6.123234262925839e-17;
const shadeWords=[
 [10277,2774.505126953125,5.756364345550537,1779.2991943359375,0.1861049085855484,0.03652597591280937],
 [10278,2828.9072265625,5.180759906768799,1779.2991943359375,0.1863839328289032,0.03652597591280937],
 [10165,2828.9072265625,4.613504886627197,1726.966796875,0.1863839328289032,0.03612012788653374],
] as const;
const plane=[-0.010580555583603718,0.010839461741935638,5.323736955497199] as const;
const light=new T.Vector3(-.60,.74,-.31).normalize();
const oldLight='col*=.90+.31*light;',main='void main(){',output='#include <colorspace_fragment>';
const fieldKey='ncContactCoverage',modeKey='ncContactMode';
const forbidden=['capeShade(','windStaticDirect(','windRotorDirect(','churchDirectOcclusion(','buildingShade(','northCourtDryOptics(','ncContact'];
type SceneGround={mesh:T.Mesh;geometry:T.BufferGeometry;material:T.ShaderMaterial;origin:readonly [number,number,number]};
type Terrain={readonly left:number;readonly right:number;readonly top:number;readonly bottom:number;
 readonly spec:{width:number;height:number;bounds:readonly number[]};readonly samples:Int16Array;isLand(x:number,z:number):boolean};
type Cover={readonly width:number;readonly height:number;readonly bytes:Uint8Array;readonly sourceSha?:string;
 legacyDistance(t:Terrain,x:number,z:number):number};
interface StudyWorld{
 readonly sun:T.Vector3;readonly terrain:Terrain;readonly cover:Cover;
 northCapeLightGroundOwner(xz:readonly [number,number,number,number]):SceneGround|undefined;
}
type Direct=T.WebGLRenderer['renderBufferDirect'];
type View=Readonly<{renderer:T.WebGLRenderer;scene:T.Scene;camera:T.PerspectiveCamera;world:StudyWorld;
 terrainSha:string;coverVerified:string;
 /** Must refer to the staged, unchanged V2 near cast member, not create a tower. */
 caster:()=>T.Mesh|undefined;
 /** Real host action, scene/flight epoch and support chemistry must still qualify. */
 qualified:()=>boolean;}>;
type Arm='variant-off'|'shade'|'role-a'|'role-b';

const shaderHead=`
uniform sampler2D ncContactCoverage;
uniform int ncContactMode;
float ncTap(vec2 local){
 vec2 uv=(local+vec2(5.))/vec2(22.5,15.1);
 if(any(lessThanEqual(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return 0.;
 return textureLod(ncContactCoverage,uv,0.).r;
}
float ncBlockFraction(vec3 wp,vec2 dx,vec2 dy,float slant,float coast){
 // Measure the exact original ground interpolation, not an added receiver.
 vec2 local=wp.xz-vec2(-61171.94124825946,-61997.00112926205);
 vec2 edge=min(local+vec2(5.),vec2(17.5,10.1)-local);
 if(any(lessThanEqual(edge,vec2(0.)))||slant>=625.||coast<80.)return 0.;
 float exactPlane=5.323736955497199+dot(local,vec2(-0.010580555583603718,0.010839461741935638));
 if(abs(wp.y-exactPlane)>.003)return 0.;
 float footprint=max(length(dx),length(dy));
 if(footprint>=4.65)return 0.;
 vec2 x=.28867513459481287*dx,y=.28867513459481287*dy;
 vec2 reach=abs(x)+abs(y)+vec2(.06);
 float border=smoothstep(0.,reach.x,edge.x)*smoothstep(0.,reach.y,edge.y);
 float covered=.25*(ncTap(local-x-y)+ncTap(local+x-y)+ncTap(local+x+y)+ncTap(local-x+y));
 return covered*border*(1.-smoothstep(2.65,4.65,footprint))*(1.-smoothstep(405.,625.,slant));
}
`;
const shaderLight=`
 float ncBlocked=0.;
 if(ncContactMode>0)ncBlocked=ncBlockFraction(p,terrainDx.xz,terrainDy.xz,d,coast);
 if(ncContactMode==1&&ncBlocked>0.)col*=.90+.31*light*(1.-ncBlocked);
 else ${oldLight}
`;
const diagnostic=output+`
 if(ncContactMode>=2&&ncBlocked>0.)gl_FragColor.rgb=vec3(ncContactMode==2?1.:0.);
`;

function declaredUnits(src:string){
 let n=0;for(const a of src.matchAll(/\buniform\s+(?:(?:lowp|mediump|highp)\s+)?(?:[iu]?sampler\w+)\s+([^;]+);/g)){
  for(const u of a[1].split(',')){
   const q=u.trim().match(/^\w+(?:\s*\[\s*(\d+)\s*\])?$/);
   if(!q)return Infinity;n+=q[1]?Number(q[1]):1;
  }
 }
 return n;
}
/** Literal old zero path; the new program is never an alternative stock lighting recipe. */
export function contactFragment(stock:string,maxTextures:number){
 if(!Number.isSafeInteger(maxTextures)||declaredUnits(stock)+1>maxTextures||
  [main,oldLight,output,'vec3 terrainDx=dFdx(p),terrainDy=dFdy(p);','mist(col,d,p.y)','col*=.25;'].some(x=>stock.split(x).length!==2)||
  forbidden.some(x=>stock.includes(x)))return;
 return stock.replace(main,shaderHead+'\n'+main).replace(oldLight,shaderLight).replace(output,diagnostic);
}
function digest(bytes:ArrayBufferView){
 const safe=new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength).slice();
 return crypto.subtle.digest('SHA-256',safe.buffer).then(result=>Array.from(new Uint8Array(result),v=>v.toString(16).padStart(2,'0')).join(''));
}
const objHooks=T.Object3D.prototype,matHooks=T.Material.prototype;
const same=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const scaleUnit=(x:T.Object3D)=>x.scale.x===1&&x.scale.y===1&&x.scale.z===1;
const noRotation=(x:T.Object3D)=>x.quaternion.w===1&&x.quaternion.x===0&&x.quaternion.y===0&&x.quaternion.z===0;
const basic=(x:T.Object3D)=>x.layers.mask===1&&x.matrixAutoUpdate&&x.matrixWorldAutoUpdate&&x.renderOrder===0&&scaleUnit(x)&&noRotation(x);
const translated=(x:T.Object3D,origin:readonly number[])=>x.matrixWorld.elements.every((v,i)=>v===(i>=12&&i<=14?origin[i-12]:i%5===0?1:0));
function coverCheck({world:w}:View){
 const {cover:c,terrain:t}=w;const [x0,z0,x1,z1]=bounds;
 const cuts=(a:number,b:number,o:number,dx:number,p:number)=>{
  if(!(dx>b-a&&b>a))return [];
  const cut=o+(Math.floor((a-o)/dx-p)+1+p)*dx;
  return cut>a&&cut<b?[a,cut,b]:[a,b];
 };
 const dx=(t.right-t.left)/c.width,dz=(t.bottom-t.top)/c.height;
 const xs=cuts(x0,x1,t.left,dx,.5),zs=cuts(z0,z1,t.top,dz,.5);
 const tx=cuts(x0,x1,t.left,(t.right-t.left)/t.spec.width,0),tz=cuts(z0,z1,t.top,(t.bottom-t.top)/t.spec.height,0);
 if(!xs.length||!zs.length||!tx.length||!tz.length)return false;
 for(const x of xs)for(const z of zs)if(!(c.legacyDistance(t,x,z)>80))return false;
 for(let i=1;i<tx.length;i++)for(let j=1;j<tz.length;j++)if(!t.isLand((tx[i-1]+tx[i])*.5,(tz[j-1]+tz[j])*.5))return false;
 for(const x of [x0,x1])for(const z of [z0,z1])if(!t.isLand(x,z))return false;
 return true;
}
const pins=(g:T.BufferGeometry)=>{
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),u=g.getAttribute('uv'),e=g.index;
 if(!(p instanceof T.BufferAttribute)||!(n instanceof T.BufferAttribute)||!(u instanceof T.BufferAttribute)||
    !(e instanceof T.BufferAttribute)||!(p.array instanceof Float32Array)||!(n.array instanceof Float32Array)||
    !(u.array instanceof Float32Array)||!(e.array instanceof Uint16Array)||p.normalized||n.normalized||u.normalized||e.normalized||
    p.itemSize!==3||n.itemSize!==3||u.itemSize!==2||e.itemSize!==1||
    p.count!==12769||n.count!==12769||u.count!==12769||e.count!==75264||g.drawRange.start!==0||
    g.drawRange.count!==Infinity||g.indirect!==null||g.groups.length||Object.keys(g.morphAttributes).length||
    Object.keys(g.attributes).length!==3)return;
 if(!shadeWords.every(([i,x,y,z,a,b],j)=>e.getX(20151*3+j)===i&&p.getX(i)===x&&p.getY(i)===y&&p.getZ(i)===z&&
     n.getX(i)===0&&n.getY(i)===1&&n.getZ(i)===normalZ&&u.getX(i)===a&&u.getY(i)===b))return;
 return [p,n,u,e].map(x=>[x,x.array,x.version] as const);
};
function ground(h:View){
 const original=h.world.northCapeLightGroundOwner(bounds);if(!original)return;
 const lanes=pins(original.geometry);if(!lanes||!coverCheck(h))return;
 const {mesh,geometry,material,origin}=original;
 // Preserve actual original plane in world space as well as local F32 words.
 const p=geometry.getAttribute('position'),tri=shadeWords.map(([i])=>[p.getX(i)+origin[0]-anchorXs[0],p.getY(i),p.getZ(i)+origin[2]-anchorZ]);
 if(!tri.every(([x,y,z])=>Math.abs(plane[0]*x+plane[1]*z+plane[2]-y)<1e-8)||origin[1]!==0)return;
 const c=h.world.cover,t=h.world.terrain,data=c.bytes,dtm=t.samples;
 return {mesh,geometry,material,still:()=>{
  const q=h.world.northCapeLightGroundOwner(bounds);
  if(!q||q.mesh!==mesh||q.geometry!==geometry||q.material!==material||!same(q.origin,origin)||
   mesh.parent!==h.scene||!mesh.visible||!basic(mesh)||mesh.material!==material||mesh.geometry!==geometry||
   !translated(mesh,origin)||mesh.castShadow||mesh.receiveShadow||mesh.onBeforeRender!==objHooks.onBeforeRender||
   mesh.onAfterRender!==objHooks.onAfterRender||h.world.cover!==c||h.world.terrain!==t||c.bytes!==data||t.samples!==dtm||!coverCheck(h))return false;
  const now=pins(geometry);
  return !!now&&now.every((x,i)=>x.every((v,j)=>v===lanes[i][j]));
 }};
}
async function caster(h:View){
 const mesh=h.caster();if(!mesh||Object.getPrototypeOf(mesh)!==T.Mesh.prototype)return;
 const parent=mesh.parent,lod=parent?.parent,geometry=mesh.geometry,m=mesh.material;
 if(!(parent instanceof T.Group)||!(lod instanceof T.LOD)||!(m instanceof T.MeshStandardMaterial)||Object.getPrototypeOf(m)!==T.MeshStandardMaterial.prototype||
  mesh.name!=='North Cape tower, authored timber and gallery'||m.transparent||!m.depthWrite||
  !m.depthTest||!m.colorWrite||geometry.index!==null||geometry.indirect!==null||geometry.groups.length||
  geometry.drawRange.start!==0||geometry.drawRange.count!==Infinity||Object.keys(geometry.morphAttributes).length)return;
 const p=geometry.getAttribute('position');
 if(!(p instanceof T.BufferAttribute)||!(p.array instanceof Float32Array)||p.itemSize!==3||p.count!==11730||p.normalized)return;
 const a=p.array,v=p.version,extent=[lod.position.x,lod.position.y,lod.position.z] as const;
 if(!anchorXs.some(x=>extent[0]===x)||extent[1]!==baseY||extent[2]!==anchorZ||await digest(a)!==casterHash)return;
 return ()=>{
  const [x,y,z]=extent,camera=h.camera.position;
  return h.caster()===mesh&&lod.parent===h.scene&&lod.children[0]===parent&&lod.levels[0]?.object===parent&&
   lod.levels[0].distance===0&&lod.update===T.LOD.prototype.update&&lod.autoUpdate&&lod.visible&&
   parent.parent===lod&&parent.children[0]===mesh&&parent.visible&&mesh.visible&&basic(lod)&&basic(parent)&&basic(mesh)&&
   mesh.parent===parent&&mesh.geometry===geometry&&mesh.material===m&&!m.transparent&&m.depthWrite&&m.depthTest&&m.colorWrite&&m.visible&&
   parent.position.lengthSq()===0&&mesh.position.lengthSq()===0&&
   lod.position.x===x&&lod.position.y===y&&lod.position.z===z&&translated(lod,extent)&&translated(mesh,extent)&&
   p===geometry.getAttribute('position')&&p.array===a&&p.version===v&&geometry.index===null&&geometry.indirect===null&&
   !geometry.groups.length&&geometry.drawRange.start===0&&geometry.drawRange.count===Infinity&&
   (camera.x-x)**2+(camera.y-y)**2+(camera.z-z)**2<740**2;
 };
}
function material(h:View,stock:T.ShaderMaterial,bytes:Uint8Array<ArrayBuffer>){
 const vertex=stock.vertexShader,fragment=stock.fragmentShader,original=stock.uniforms,version=stock.version;
 const amended=contactFragment(fragment,h.renderer.capabilities.maxTextures);
 const role=()=>stock.constructor===T.ShaderMaterial&&stock.visible&&stock.depthTest&&stock.depthWrite&&stock.colorWrite&&
  !stock.transparent&&!stock.alphaToCoverage&&!stock.alphaTest&&!stock.alphaHash&&!stock.wireframe&&!stock.polygonOffset&&
  !stock.stencilWrite&&!stock.clipping&&!stock.clippingPlanes?.length&&!stock.lights&&!stock.uniformsGroups.length&&
  stock.toneMapped&&stock.side===T.FrontSide&&stock.blending===T.NormalBlending&&stock.depthFunc===T.LessEqualDepth&&
  !stock.premultipliedAlpha&&stock.opacity===1&&
  stock.onBeforeCompile===matHooks.onBeforeCompile&&stock.onBeforeRender===matHooks.onBeforeRender&&
  stock.customProgramCacheKey===matHooks.customProgramCacheKey&&original.sun?.value===h.world.sun;
 if(!amended||!role()||fieldKey in original||modeKey in original||'SURVEY_LIGHT' in stock.defines)return;
 const tex=new T.DataTexture(bytes,450,302,T.RedFormat,T.UnsignedByteType);
 tex.colorSpace=T.NoColorSpace;tex.generateMipmaps=false;tex.flipY=false;tex.unpackAlignment=1;
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;
 const versionGPU=tex.version,versionSource=tex.source.version,image=tex.image,dataSource=tex.source;
 const mode={value:0},field={value:tex},m=new T.ShaderMaterial().copy(Object.create(stock,{uniforms:{value:{}}}) as T.ShaderMaterial);
 m.fragmentShader=amended;
 m.uniforms={...original,ncContactCoverage:field,ncContactMode:mode};
 const keys=Object.entries(original),defs=Object.entries(stock.defines),priorDef=stock.defines,ownDef=m.defines,ownVersion=m.version;
 let dead=false;
 return {m,mode,still:()=>!dead&&role()&&stock.vertexShader===vertex&&stock.fragmentShader===fragment&&
   stock.version===version&&m.version===ownVersion&&m.vertexShader===vertex&&m.fragmentShader===amended&&
   stock.uniforms===original&&m.defines===ownDef&&stock.defines===priorDef&&defs.every(([k,v])=>ownDef[k]===v&&priorDef[k]===v)&&
   Object.keys(priorDef).length===defs.length&&Object.keys(ownDef).length===defs.length&&
   Object.keys(original).length===keys.length&&Object.keys(m.uniforms).length===keys.length+2&&
   keys.every(([k,v])=>original[k]===v&&m.uniforms[k]===v)&&m.uniforms[fieldKey]===field&&
   m.uniforms[modeKey]===mode&&field.value===tex&&tex.source===dataSource&&tex.version===versionGPU&&dataSource.version===versionSource&&
   tex.image===image&&image.data===bytes&&image.width===450&&image.height===302&&tex.format===T.RedFormat&&
   tex.type===T.UnsignedByteType&&!tex.flipY&&!tex.generateMipmaps&&tex.unpackAlignment===1&&tex.colorSpace===T.NoColorSpace&&
   tex.magFilter===T.LinearFilter&&tex.minFilter===T.LinearFilter&&tex.wrapS===T.ClampToEdgeWrapping&&tex.wrapT===T.ClampToEdgeWrapping&&
   ['visible','side','depthTest','depthWrite','colorWrite','depthFunc','toneMapped','blending','wireframe','alphaTest','alphaHash','opacity',
    'premultipliedAlpha','alphaToCoverage','stencilWrite','clipping','polygonOffset','transparent','onBeforeCompile','onBeforeRender',
    'customProgramCacheKey'].every(k=>m[k as keyof typeof m]===stock[k as keyof typeof stock]),
  dispose(){if(!dead){dead=true;mode.value=0;m.dispose();tex.dispose();}}};
}
type Ticket=NonNullable<Awaited<ReturnType<typeof stageNorthCapeContact>>>;
/** Authenticate original inputs. This preparation itself makes no GL call or draw. */
export async function stageNorthCapeContact(h:View,source:Uint8Array,signal:AbortSignal){
 try{
  if(T.REVISION!=='187'||source.length!==450*302||signal.aborted||!h.qualified()||
   h.coverVerified!==coverDecoded||h.terrainSha!==terrainHash||h.world.cover.sourceSha!==coverHash||
   h.world.cover.width!==4096||h.world.cover.height!==2720||h.world.terrain.spec.width!==4096||
   h.world.terrain.spec.height!==2720||!same(h.world.terrain.spec.bounds,[-64.47,45.94,-61.93,47.10])||
   !h.world.sun.equals(light))return;
  const bytes=new Uint8Array(source),g=ground(h),original=await caster(h);
  if(!g||!original||!g.still()||!original()||await digest(bytes)!==fieldHash||signal.aborted||!h.qualified())return;
  const paint=material(h,g.material,bytes);if(!paint)return;
  const known=()=>!signal.aborted&&h.qualified()&&h.world.sun.equals(light)&&g.still()&&original()&&paint.still();
  if(!known()){paint.dispose();return;}
  return {h,...g,variant:paint.m,mode:paint.mode,valid:known,dispose:paint.dispose};
 }catch{return;}
}

/** Future, explicitly controlled native replay only. May compile, never draws.
 * Wait for the actual linked native handle; Vite is not a link test. */
export async function linkNorthCapeContact(q:Ticket,signal:AbortSignal){
 try{
  const {renderer:r,scene,camera}=q.h,gl=r.getContext();
  if(signal.aborted||!q.valid()||r.getRenderTarget()!==null||gl.isContextLost())return;
  const group=new T.Group(),mesh=new T.Mesh(q.geometry,q.variant);
  mesh.position.copy(q.mesh.position);group.add(mesh);
  const linked=r.compile(group,camera,scene);
  if(linked.size!==1||!linked.has(q.variant))return;
  const program=()=>(r.properties.get(q.variant) as {currentProgram?:{program:WebGLProgram;isReady():boolean}}).currentProgram;
  const p=program();if(!p?.program)return;
  const still=()=>!signal.aborted&&!gl.isContextLost()&&r.getContext()===gl&&r.getRenderTarget()===null&&program()===p;
  for(let i=0;i<180&&still();i++){
   if(p.isReady()){
    if(gl.isProgram(p.program)&&gl.getProgramParameter(p.program,gl.LINK_STATUS)===true&&q.valid())return still;
    return;
   }
   await new Promise(r=>setTimeout(r,16));
  }
 }catch{return;}
}

function defaultRaster(h:View){
 const {renderer:r,camera:c,scene:s}=h,gl=r.getContext(),a=gl.getContextAttributes();
 const vp=gl.getParameter(gl.VIEWPORT) as Int32Array;
 return vp?.length===4&&vp[0]===0&&vp[1]===0&&vp[2]===1080&&vp[3]===700&&'DRAW_FRAMEBUFFER_BINDING' in gl&&r.capabilities.isWebGL2&&r.capabilities.logarithmicDepthBuffer&&
  !r.capabilities.reversedDepthBuffer&&!gl.isContextLost()&&a?.depth===true&&a.antialias===true&&
  gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null&&gl.getParameter(gl.SAMPLES)===4&&
  !gl.isEnabled(gl.SCISSOR_TEST)&&!gl.isEnabled(gl.SAMPLE_COVERAGE)&&
  gl.drawingBufferWidth===1080&&gl.drawingBufferHeight===700&&r.getPixelRatio()===1&&
  r.getRenderTarget()===null&&r.sortObjects&&!r.xr.enabled&&!r.xr.isPresenting&&!r.shadowMap.enabled&&
  !r.localClippingEnabled&&!r.clippingPlanes.length&&!r.getScissorTest()&&!s.overrideMaterial&&
  r.outputColorSpace===T.SRGBColorSpace&&r.toneMapping===T.ACESFilmicToneMapping&&r.toneMappingExposure===1&&
  c.parent===null&&c.fov===53&&c.zoom===1&&!c.reversedDepth&&c.layers.mask===1&&
  c.view===null&&c.filmOffset===0&&c.near===.08&&c.far===350000&&c.aspect===1080/700;
}

/** Install the returned delegate once in a detached harness BEFORE V2
 * records its expected renderBufferDirect reference. This factory does
 * not set renderer properties and its open/close never swaps mesh.material. */
export function northCapeContactDraw(r:T.WebGLRenderer,native:Direct){
 type Epoch={q:Ticket;linked:()=>boolean;used:number;refused:boolean};
 let epoch:Epoch|undefined;
 const direct:Direct=function(this:T.WebGLRenderer,...a){
  const e=epoch,owner=e?.q;
  if(e&&owner&&a[4]===owner.mesh){
   let match=false;
   try{
    const {h}=owner;
    match=this===r&&owner.valid()&&e.linked()&&a[0]===h.camera&&a[1]===h.scene&&a[2]===owner.geometry&&
     a[3]===owner.material&&a[5]===null&&!e.used&&!e.refused&&defaultRaster(h);
   }catch{match=false;}
   if(match){
    e.used++;native.call(this,a[0],a[1],a[2],owner.variant,a[4],a[5]);return;
   }
   e.refused=true;
  }
  native.call(this,...a);
 };
 function paint(q:Ticket,linked:()=>boolean,arm:Arm,draw:()=>void){
  if(epoch)throw Error('Nested detached North Cape contact observer');
  let permit=false;
  try{permit=q.h.renderer===r&&q.valid()&&linked()&&defaultRaster(q.h);}catch{/* Existing renderer wins. */}
  if(!permit){draw();return {substitutions:0,refused:true};}
  const e:Epoch={q,linked,used:0,refused:false};epoch=e;
  q.mode.value=({'variant-off':0,shade:1,'role-a':2,'role-b':3} satisfies Record<Arm,number>)[arm];
  try{draw();return {substitutions:e.used,refused:e.refused||e.used!==1};}
  finally{q.mode.value=0;epoch=undefined;}
 }
 return {direct,paint};
}
