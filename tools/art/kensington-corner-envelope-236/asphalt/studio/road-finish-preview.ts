import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import evidence from './DETACHED-CONTEXT.json';
import proposed from './ROAD-SEAT.json';
import chart from './PAVED-CHART.json';
import expected from './EXPECTED-LANES.json';
import {makeAsphaltFinish,seatedRoadOriginal,exactRoadCarrierState,asphaltVersion,roadA,roadB,type V2} from './asphalt-finish.ts';
import {currentRoadLeaf} from './road-native-leaf.ts';
import {originalDetachedSurface as geometry,issueSeatedCarrier,LANES} from './seat-carrier.ts';

const q=new URLSearchParams(location.search),mode=q.get('mode')??'old',profile=q.get('lens')??'street';
const lens={
 street:{eye:[-24,4.8,-12.6],look:[-2,3.65,-3.25]},
 edge:{eye:[-10.0,3.0,8.0],look:[-17,2.05,-7.0]},
 overview:{eye:[-27,15,25],look:[-9,2.2,0]}, 
} as const;
const choice=lens[profile as keyof typeof lens];
if(T.REVISION!=='187'||!choice||mode!=='old')throw Error('new detached fixture always opens at original seated material');
const file='broadway-236-corner';
const HASH='464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3';
const reply=await fetch('./models/'+file+'.glb');if(!reply.ok)throw Error('missing native audit model');
const raw=await reply.arrayBuffer();
const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');
if(h!==HASH)throw Error('exact detached structure payload differs');
const building=(await new GLTFLoader().parseAsync(raw,'./models/')).scene;
const scene=new T.Scene();scene.background=new T.Color(0x84939a);scene.fog=new T.FogExp2(0x84939a,.0075);
let triangles=0;
building.traverse(o=>{if(o instanceof T.Mesh){o.receiveShadow=true;o.castShadow=true;triangles+=o.geometry.getAttribute('position').count/3;}});
if(triangles!==5236)throw Error('wrong exact structure arm');
scene.add(building);
const fieldPaint=new T.MeshStandardMaterial({color:0x67694e,roughness:1,metalness:0,side:T.FrontSide});
fieldPaint.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 sectionM;\n').replace('#include <begin_vertex>','#include <begin_vertex>\nsectionM=uv;\n');
 s.fragmentShader=s.fragmentShader.replace('#include <common>', `#include <common>
   varying vec2 sectionM;
   float contactN(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec4 b=fract(sin(dot(i,vec2(21.17,77.3))+vec4(0.,21.17,77.3,98.47))*43758.5453);
    return mix(mix(b.x,b.y,f.x),mix(b.z,b.w,f.x),f.y);
   }`).replace('#include <color_fragment>',`#include <color_fragment>
   vec2 q=sectionM;
   float base=contactN(q*.38),fiber=contactN(q*6.4);
   float fine=(1.-smoothstep(.045,.50,max(fwidth(q.x),fwidth(q.y))))*(fiber-.5);
   diffuseColor.rgb *= .86+.25*base+.14*fine;
   diffuseColor.rgb += vec3(.019,.013,.000)*max(0.,base-.43);
 `);
};
fieldPaint.customProgramCacheKey=()=> 'q236-local-context-authored-verge-v1';
const floor=new T.Mesh(geometry(evidence.ground.vertices),fieldPaint);floor.receiveShadow=true;
scene.add(floor);
const verts=proposed.vertices,expectedTriangles=54;
if(verts.length!==expectedTriangles*3||!verts.every(v=>v.length===6&&v.every(Number.isFinite)))throw Error('seated road storage differs');
if(chart.contextSHA256!==proposed.detachedContextSHA256||chart.triangles!==54||chart.nativeKindCode!==64||
 chart.projectedSupportM2!==532.9225504984329||chart.maxPosition32PlusLaneErrorM>=.000014)throw Error('old authorized paved chart differs');
const baseline=seatedRoadOriginal(),roadSurface=new T.Mesh(geometry(verts,true),baseline);
const u=(v:number[]):V2=>{if(v.length!==2)throw Error('wrong chart dimension');return [v[0],v[1]];};
const a=chart.chart,art=makeAsphaltFinish({origin:u(a.origin),across:u(a.across),along:u(a.along),halfWidthM:a.halfWidthM},{witness:true});
roadSurface.receiveShadow=true;scene.add(roadSurface);roadSurface.updateMatrixWorld(true);
const mid=(m:T.Material)=>{const id=(m as T.Material&{readonly id?:number}).id;
 if(typeof id!=='number'||!Number.isSafeInteger(id))throw Error('missing sorted material identity');return id;};
if(!exactRoadCarrierState(baseline,art.material)||mid(art.material)<=mid(baseline))throw Error('changed old road render state');
const own=issueSeatedCarrier(roadSurface.geometry,roadSurface);
const sha=async(d:ArrayBufferView)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(new Uint8Array(d.buffer,d.byteOffset,d.byteLength)))),
 n=>n.toString(16).padStart(2,'0')).join('');
const pin=Object.fromEntries(await Promise.all(LANES.map(async(n,i)=>[n,await sha(own.data[i])])));
const atlasHash=await sha(art.bytes);
if(!LANES.every(n=>pin[n]===expected[n])||atlasHash!==expected.atlas)throw Error('road geometry or original procedural grain payload changed');
scene.add(new T.HemisphereLight(0xd3e3ee,0x665948,1.9));
const sun=new T.DirectionalLight(0xffe3be,2.32);
sun.position.set(-19,33,24);sun.target.position.set(4,2,0);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-32;sun.shadow.camera.right=35;sun.shadow.camera.top=26;sun.shadow.camera.bottom=-29;
sun.shadow.camera.near=.3;sun.shadow.camera.far=103;sun.shadow.bias=-.00014;sun.shadow.normalBias=.016;
scene.add(sun,sun.target);
const view=new T.PerspectiveCamera(43,1200/760,.1,160);
view.position.set(choice.eye[0],choice.eye[1],choice.eye[2]);view.lookAt(choice.look[0],choice.look[1],choice.look[2]);view.updateMatrixWorld(true);
const r=new T.WebGLRenderer({antialias:true,alpha:false,logarithmicDepthBuffer:true,preserveDrawingBuffer:true});
r.setSize(1200,760);r.setPixelRatio(1);r.shadowMap.enabled=true;r.toneMapping=T.ACESFilmicToneMapping;
document.body.append(r.domElement);
const ctx=r.getContext();
if(!(ctx instanceof WebGL2RenderingContext))throw Error('requires original WebGL2');
const gl:WebGL2RenderingContext=ctx;
type Phase='original'|'neutral'|'active'|'repeat'|'restore'|'roleA'|'roleB';
const phases=new Set<Phase>(['original','neutral','active','repeat','restore','roleA','roleB']);
type Submission=Readonly<{object:number;geo:number;submittedMaterial:number;originalMaterial:number;renderOrder:number;
 triangleCount:number;opaque:boolean;depthTest:boolean;depthWrite:boolean;caster:boolean;receiver:boolean}>;
r.debug.checkShaderErrors=true;
r.debug.onShaderError=(g,prog,v,f)=>{throw Error('local road fixture link: '+[g.getProgramInfoLog(prog),g.getShaderInfoLog(v),g.getShaderInfoLog(f)].join(' | '));};
const baseDraw=r.renderBufferDirect,baseArrays=gl.drawArrays;
const resources=new Map<number,{vertex:string;fragment:string}>();
const evidencePrograms=()=>Array.from(resources,([id,source])=>({id,...source}));
function paint(phase:Phase){
 if(!phases.has(phase))throw Error('unknown fixed detached road phase');
 if(r.renderBufferDirect!==baseDraw||gl.drawArrays!==baseArrays||!own.exact(baseline)||!exactRoadCarrierState(baseline,art.material)||
    gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null||gl.getError()!==gl.NO_ERROR)throw Error('detached source lease is not clean');
 const updated=phase!=='original'&&phase!=='restore';
 const m=updated?art.material:baseline;
 const matched=phase==='active'||phase==='repeat',gain=matched?1:0,mark=phase==='roleA'?1:phase==='roleB'?-1:0;
 art.configure(gain,mark);
 let count=0,seen:ReturnType<typeof currentRoadLeaf>|undefined;
 const captureLeaf:typeof baseArrays=function(this:WebGL2RenderingContext,...v){
  if(this!==gl||gl.drawArrays!==captureLeaf||v.length!==3||v[0]!==gl.TRIANGLES||v[1]!==0||v[2]!==162||
    count!==0||!own.exact(m))throw Error('unexpected actual native road command');
  const leaf=currentRoadLeaf(gl,r,{P:view.projectionMatrix,MV:roadSurface.modelViewMatrix,phase,gain,mark,
   expectedData:own.data as ArrayBufferView[],grain:art.grain});
  Reflect.apply(baseArrays,this,v);count++;seen=leaf;
 };
 const trace:Submission[]=[];
 const tap:typeof baseDraw=function(this:T.WebGLRenderer,c,s,g,m0,o,group){
  if(o===roadSurface){
   if(group!==null||g!==roadSurface.geometry||m0!==m||!own.exact(m))throw Error('unexpected sorted road call');
  }
  if(!s||s===scene)
   trace.push({object:o.id,geo:g.id,submittedMaterial:mid(m0),originalMaterial:o===roadSurface?mid(baseline):mid(m0),
    renderOrder:o.renderOrder,triangleCount:(group?.count??g.index?.count??g.attributes.position.count)/3,
    opaque:!m0.transparent,depthTest:m0.depthTest,depthWrite:m0.depthWrite,caster:o.castShadow,receiver:o.receiveShadow});
  if(o!==roadSurface)Reflect.apply(baseDraw,this,[c,s,g,m0,o,group]);
  else{
   if(gl.drawArrays!==baseArrays)throw Error('foreign actual draw callback');
   gl.drawArrays=captureLeaf;
   try{Reflect.apply(baseDraw,this,[c,s,g,m0,o,group]);}
   finally{if(gl.drawArrays===captureLeaf)gl.drawArrays=baseArrays;}
  }
 };
 try{
  roadSurface.material=m;r.renderBufferDirect=tap;r.render(scene,view);
  if(count!==1||!seen||r.renderBufferDirect!==tap||gl.drawArrays!==baseArrays||!own.exact(m)||gl.getError()!==gl.NO_ERROR||
    gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null)throw Error('unqualified seated draw');
  const {sources,...native}=seen;
  const id=native.program,prior=resources.get(id);
  if(prior&&(sources.vertex!==prior.vertex||sources.fragment!==prior.fragment))throw Error('changed linked native source for original program');
  if(!prior)resources.set(id,sources);
  return Object.freeze({phase,lens:profile,style:asphaltVersion,modelSHA256:h,geometrySHA256:pin,grainSHA256:atlasHash,triangles,
   originalTerrainTriangles:evidence.ground.emittedTriangles,roadTriangles:expectedTriangles,roadCastShadow:false,
   exactNominalSeatM:.037,oldRoadSurfaceStillOldXZAndRGB:true,noSurvey:true,playerMounted:false,studioOnly:true,
   p:view.projectionMatrix.toArray(),v:view.matrixWorldInverse.toArray(),m:roadSurface.matrixWorld.toArray(),
   nativeRaster:[gl.drawingBufferWidth,gl.drawingBufferHeight],css:[r.domElement.clientWidth,r.domElement.clientHeight],
   physicalAlpha:gl.getContextAttributes()?.alpha,rgbaBits:[gl.RED_BITS,gl.GREEN_BITS,gl.BLUE_BITS,gl.ALPHA_BITS].map(x=>gl.getParameter(x)),
   glSamples:gl.getParameter(gl.SAMPLES),logDistance:r.capabilities.logarithmicDepthBuffer,
   trace,native,roadRoleColors:[roadA,roadB],pixelEvidenceNotProvidedByThisMetadata:true});
 }finally{
  if(roadSurface.material===m)roadSurface.material=baseline;
  if(r.renderBufferDirect===tap)r.renderBufferDirect=baseDraw;
  art.configure(0);
 }
}
// Original default-framebuffer RGBA (bottom-to-top); keep physical alpha separate
// from browser PNG behavior. Source is optometry-only, never game code.
function readRGBA(){
 if(gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)!==null||gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null)
  throw Error('readback outside default framebuffer');
 const a=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
 gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,a);
 if(gl.getError()!==gl.NO_ERROR)throw Error('road fixture readback fault');
 let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));
 return btoa(s);
}
const initial=paint('original');
Object.assign(window,{roadFinishReady:initial,roadFinishStudy:Object.freeze({paint,readRGBA,programs:evidencePrograms})});
