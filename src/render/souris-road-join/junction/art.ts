/** Detached original junction diffuse/roughness only; no scene attach. */
import * as T from 'three';
import signed from './SOURCE.json' with{type:'json'};
type Pt=readonly [number,number];
type Edge=readonly [Pt,Pt];
type Key=keyof typeof signed.arguments;
const KEYS=Object.keys(signed.arguments).sort() as Key[];
const HASH=(d:Uint8Array<ArrayBuffer>)=>crypto.subtle.digest('SHA-256',d).then(b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join(''));
export const SOURCE='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
export const STOCK='pei-road-surface-v3-pavement|mapped-aggregate-b1';
export const GAIN='junction143MaterialOn';
export const protectedIDs=Object.freeze([[570,606],[2808,2820],[8424,8427]]);
export const ROADS=Object.freeze(signed.arms.map(v=>Object.freeze({ordinal:v.nrn,start:Math.min(...v.native.map(x=>x[0])),end:Math.max(...v.native.map(x=>x[1])),
 axis:v.dir as unknown as Pt,length:v.length,half:v.halfWidth,cutoff:v.cutoff as unknown as Edge})));
const EDGES=signed.literalLongOuterSides as unknown as readonly Edge[];
const THIN=signed.narrowTrueGap.slitSegments as unknown as readonly Edge[];
const TIP=signed.narrowTrueGap.mouthWidth;
const trig=(x:number)=>Math.max(0,Math.min(x,1));
const smooth=(a:number,b:number,c:number)=>{const v=trig((c-a)/(b-a));return v*v*(3-2*v);};
export function onArm(v:number){
 return Number.isInteger(v)?ROADS.findIndex(x=>v>=x.start&&v<x.end):-1;
}
export function segmentDistance(p:Pt,a:Pt,b:Pt){
 const dx=b[0]-a[0],dy=b[1]-a[1],u=p[0]-a[0],v=p[1]-a[1];
 const t=trig((u*dx+v*dy)/Math.max(1e-12,dx*dx+dy*dy));
 return Math.hypot(u-t*dx,v-t*dy);
}
const d=(p:Pt,edges:readonly Edge[])=>Math.min(...edges.map(([a,b])=>segmentDistance(p,a,b)));
export function endpointWeight(p:Pt,arm:number){
 const a=ROADS[arm];if(!a)return 0;
 const station=p[0]*a.axis[0]+p[1]*a.axis[1];
 return 1-smooth(a.length-13,a.length-.55,station);
}
export function boundaryAt(p:Pt,mPerPixel:number){
 const trueExterior=d(p,EDGES),slit=d(p,THIN),clampedMin=Math.min(slit,trueExterior);
 const narrow=1-smooth(.24,.66,TIP/Math.max(.005,mPerPixel));
 return {effective:clampedMin+(trueExterior-clampedMin)*narrow,trueExterior,distanceIncludingActualSlit:clampedMin,subpixelSlitWeight:narrow};
}
export const ART=Object.freeze([
 // V1: evaluate continuity without inventing a bold new surface.
 {name:'joint only',macro:.34,mottle:.39,mineral:.015,collar:.13,roughness:.68,repair:.052},
 // V2: force a visible independent broad-contrast plate for critique.
 {name:'coarse mineral contrast',macro:.92,mottle:1.,mineral:.042,collar:.19,roughness:1.,repair:.135},
 // V3: color-balanced open mineral fields, separated age and smaller
 // corrective aggregate. No uniform repaint discount across the whole lot.
 {name:'continuous weathered asphalt',macro:.72,mottle:.78,mineral:.024,collar:.095,roughness:.81,repair:.096},
] as const);
const C='#include <common>',V='#include <begin_vertex>',A='#include <alphatest_fragment>',RF='#include <roughnessmap_fragment>';
const asFloat=(x:number)=>x.toFixed(8);
const pt=(p:readonly number[])=>'vec2('+p.map(asFloat).join(',')+')';
const exact=(s:string,k:string,next:string)=>s.split(k).length===2?s.replace(k,next):undefined;
const vertexDecl='\n flat out highp int j143Arm; varying highp vec2 j143Local;\n';
const fragmentDecl='\n flat in highp int j143Arm; varying highp vec2 j143Local; uniform float '+GAIN+';\n';
const spans=ROADS.map((x,i)=>'if(gl_VertexID>='+x.start+'&&gl_VertexID<'+x.end+')j143Arm='+i+';').join('\n');
const vertex=`
 j143Arm=-1;
 j143Local=position.xz-${pt(signed.localOrigin)};
 if(modelMatrix[3].x==72500.&&modelMatrix[3].y==0.&&modelMatrix[3].z==17500.&&
    all(equal(modelMatrix[0],vec4(1.,0.,0.,0.)))&&all(equal(modelMatrix[1],vec4(0.,1.,0.,0.)))&&
    all(equal(modelMatrix[2],vec4(0.,0.,1.,0.)))&&modelMatrix[3].w==1.&&abs(roadSurface.y-64./127.)<.0002){
  ${spans}
 }`;
const per=(name:string,edges:readonly Edge[])=>`
 float ${name}(vec2 x){
  float d=1000.;
  ${edges.map(([a,b])=>`d=min(d,j143Segment(x,${pt(a)},${pt(b)}));`).join('\n  ')}
  return d;
 }`;
const helper=`
 float j143Segment(vec2 p,vec2 a,vec2 b){
  vec2 u=b-a,w=p-a;
  return length(w-u*clamp(dot(w,u)/dot(u,u),0.,1.));
 }
 ${per('j143Outer',EDGES)}
 ${per('j143ActualNarrowSlit',THIN)}
 float j143Endpoint(int arm,vec2 p){
  ${ROADS.map((a,i)=>`if(arm==${i})return 1.-smoothstep(${asFloat(a.length-13)},${asFloat(a.length-.55)},dot(p,${pt(a.axis)}));`).join('\n  ')}
  return 0.;
 }
 float j143Metric(vec2 p){return max(length(dFdx(p)),length(dFdy(p)));}
 `;
const scopeCalc=`
 float j143Foot=j143Metric(j143Local);
 float j143Value=0.,j143Shoulder=abs(vRoadSurface.x),j143Join=0.,j143Roughness=.98;
 float j143TrueOuter=25.;
 vec2 j143p=j143Local;
 if(j143Arm>=0&&junction143MaterialOn>0.){
  // Screen-footprint averaging is applied before the detailed branch. The
  // broad material is useful below its metre-scale decorrelation length.
  j143Value=clamp(junction143MaterialOn,0.,1.)*j143Endpoint(j143Arm,j143p)
    *(1.-smoothstep(17.,32.,j143Foot));
  // Near-T shoulder policy alone: true perimeter instead of per-strip lips.
  j143Join=j143Value*(1.-smoothstep(8.,17.,length(j143p)));
  j143TrueOuter=j143Outer(j143p);
  float slit=j143ActualNarrowSlit(j143p);
  float sub=1.-smoothstep(.24,.66,${asFloat(TIP)}/max(.005,j143Foot));
  float noncancellingDistance=mix(min(slit,j143TrueOuter),j143TrueOuter,sub);
  j143Shoulder=1.-clamp(noncancellingDistance/3.6,0.,1.);
 }
`;
type Style=typeof ART[number];
function colour(v:Style){
 return `
 if(j143Value>.0001){
  // A single non-periodic local bed crosses all three source arms. It is
  // original illustration, not a claimed patch, crack, line or tire rut.
  vec2 b=mat2(.893,-.450,.450,.893)*j143p;
  vec2 fn=vec2(roadNoise(b*.075+vec2(16.9,-35.7)),roadNoise(b*.093+vec2(2.1,13.8)));
  vec2 warp=(fn-.5)*5.25;
  float rock=roadNoise((b+warp)*vec2(.118,.202)+vec2(30.6,2.7));
  float openAge=roadNoise((j143p+.57*warp)*vec2(.052,.083)+vec2(45.2,-18.4));
  float mediumFade=1.-smoothstep(1.36,4.3,j143Foot);
  float mixed=roadNoise((b-warp)*vec2(.177,.293)+vec2(-72.1,25.2));
  float broad=roadNoise((b+.81*warp)*vec2(.091,.117)+vec2(6.3,-81.4));
  float cor=roadNoise((j143p+warp)*vec2(.44,.39)+vec2(-63.7,4.2));
  float mottled=(rock-.5)*.174+(broad-.5)*.16+(mixed-.5)*.063*mediumFade+
    (cor-.5)*.037*(1.-smoothstep(.35,1.4,j143Foot));
  // Irregular larger resurfaced aggregate, all softness, no ruler edge.
  float ageDifference=smoothstep(.42,.81,openAge*.53+rock*.38+mixed*.09)-.38;
  float outerShelf=(1.-smoothstep(.24,2.18,j143TrueOuter))*
    smoothstep(.33,.80,rock*.45+broad*.55);
  // No tint or invented shoulder outside the already resolved road. Keep
  // original outer rim as donor in the last few centimetres, with 1px taper.
  float rimAA=clamp(j143Foot*.43,.115,1.24);
  float inboard=smoothstep(.002,rimAA+.1,j143TrueOuter);
  float tone=1.+mottled*${asFloat(v.mottle)}+ageDifference*${asFloat(v.repair)}-outerShelf*${asFloat(v.collar)};
  vec3 mineral=vec3(1.012,1.001,.981)+vec3(.42,.21,-.46)*(rock-.5)*${asFloat(v.mineral)}*3.3;
  vec3 commonBody=roadPaveBasis*mineral*tone;
  float apex=1.-smoothstep(9.,22.,length(j143p));
  float strength=j143Value*inboard*(${asFloat(v.macro)}+apex*.075);
  diffuseColor.rgb=mix(diffuseColor.rgb,commonBody,strength);
  j143Roughness=clamp(.966+(openAge-.53)*.10+(rock-.5)*.083+outerShelf*.04,.86,.993);
 }
 `;
}
export function shaderStudy(vert:string,frag:string,style:0|1|2){
 if(!vert.includes('roadSurface')||!vert.includes('vAggregateMetric')||!frag.includes('roadPaveBasis')||frag.includes(GAIN))return;
 const v0=exact(vert,C,C+vertexDecl);
 const v=v0&&exact(v0,V,V+vertex);
 let f=exact(frag,C,C+fragmentDecl+helper);
 f=f&&exact(f,'   float edgePx=fwidth(vRoadSurface.x);','   float edgePx=fwidth(vRoadSurface.x);'+scopeCalc);
 // Same old stock formulas, but genuine inner overlap lips don't darken at the T.
 f=f&&exact(f,'    float edge=abs(vRoadSurface.x);\n    float edgeFade=','    float edge=abs(vRoadSurface.x);\n    if(j143Join>0.)edge=mix(edge,j143Shoulder,j143Join);\n    float edgeFade=');
 f=f&&exact(f,'    float polish=wheel*edgeFade*mix(-.13,-.06,paved)*max(paved,gravel);',
  '    float polish=wheel*edgeFade*mix(-.13,-.06,paved)*max(paved,gravel);if(j143Join>0.)polish*=1.-j143Join;');
 f=f&&exact(f,'    float useEdge=smoothstep(.72,.98,abs(vRoadSurface.x))*(1.-smoothstep(.10,.63,edgePx));',
  '    float edgeForNewAsphalt=abs(vRoadSurface.x);if(j143Join>0.)edgeForNewAsphalt=mix(edgeForNewAsphalt,j143Shoulder,j143Join);\n    float useEdge=smoothstep(.72,.98,edgeForNewAsphalt)*(1.-smoothstep(.10,.63,edgePx));');
 f=f&&exact(f,A,A+colour(ART[style]));
 f=f&&exact(f,RF,RF+`\n if(j143Value>.0001)roughnessFactor=mix(roughnessFactor,j143Roughness,j143Value*${asFloat(ART[style].roughness)});\n`);
 return v&&f?{vertex:v,fragment:f}:undefined;
}
type Owner={mesh:T.Mesh;geometry:T.BufferGeometry;material:T.MeshStandardMaterial;registered:()=>boolean;sourceRoad:string};
const abi=(o:Owner)=>{
 const {mesh,geometry:g,material:m}=o;
 return o.registered()&&mesh.material===m&&mesh.parent?.name==='PEI National Road Network'&&
  mesh.position.y===0&&mesh.position.x===72500&&mesh.position.z===17500&&
  mesh.matrixWorld.elements.every((x,i)=>x===signed.views[0].M[i])&&m.customProgramCacheKey()===STOCK&&m.alphaToCoverage&&m.opacity===1&&m.vertexColors&&m.depthFunc===T.LessEqualDepth&&
  m.side===T.DoubleSide&&!m.transparent&&m.depthTest&&m.depthWrite&&m.colorWrite&&m.polygonOffset&&m.polygonOffsetUnits===-2&&m.polygonOffsetFactor===-2&&
  m.blending===T.CustomBlending&&m.blendSrcAlpha===T.ZeroFactor&&m.blendDstAlpha===T.OneFactor&&
  !g.index&&!g.morphTargetsRelative&&!Object.keys(g.morphAttributes).length&&g.getIndirect()===null&&!g.groups.length&&g.drawRange.start===0&&[Infinity,8427].includes(g.drawRange.count)&&
  Object.keys(g.attributes).sort().join(',')===KEYS.join(',')&&T.REVISION==='187'&&o.sourceRoad===SOURCE;
};
const buf=(a:T.BufferAttribute)=>new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength).slice();
export async function detachedJunction(owner:Owner,style:0|1|2){
 if(!crypto?.subtle||!abi(owner))return;
 const {geometry:g,material:old}=owner,cache=old.customProgramCacheKey,compile=old.onBeforeCompile;
 const attrs=KEYS.map(k=>{
  const p=signed.arguments[k],a=g.getAttribute(k);
  if(!(a instanceof T.BufferAttribute)||a.count!==8427||a.itemSize!==p.size||a.normalized!==p.normalized||
   !(p.normalized?a.array instanceof Int8Array:a.array instanceof Float32Array)||a.array.byteLength!==8427*p.stride)return;
  return {k,a,version:a.version,ref:a.array,initial:buf(a)};
 });
 if(attrs.some(a=>!a))return;
 const alive=()=>abi(owner)&&old.customProgramCacheKey===cache&&old.onBeforeCompile===compile&&attrs.every(v=>v&&g.getAttribute(v.k)===v.a&&v.ref===v.a.array&&v.version===v.a.version);
 const exactNow=()=>alive()&&attrs.every(v=>{if(!v)return false;const raw=new Uint8Array(v.ref.buffer,v.ref.byteOffset,v.ref.byteLength);return v.initial.every((x,i)=>x===raw[i]);});
 const pass=await Promise.all(attrs.map(async v=>{
  const a=v!,p=signed.arguments[a.k];return await HASH(a.initial)===p.sha&&await HASH(a.initial.slice(8424*p.stride))===p.protectedBevel;
 }));
 if(!pass.every(Boolean)||!exactNow())return;
 const original={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
 compile.call(old,original as Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0],undefined as unknown as T.WebGLRenderer);
 const enc=new TextEncoder();
 const [v,f]=await Promise.all([HASH(enc.encode(original.vertexShader)),HASH(enc.encode(original.fragmentShader))]);
 if(!exactNow()||v!==signed.stockProgram.vertex||f!==signed.stockProgram.fragment||
   Object.keys(original.uniforms).sort().join(',')!==signed.stockProgram.originalUniforms.join(','))return;
 const probe=shaderStudy(original.vertexShader,original.fragmentShader,style);if(!probe)return;
 const material=old.clone(),gain={value:0};
 let live=true,linked=false;
 material.customProgramCacheKey=()=>STOCK+'|pei-junction-72378-prospective-'+style;
 material.onBeforeCompile=(p,r)=>{
  compile.call(old,p,r);
  if(!live||!alive()||p.vertexShader!==original.vertexShader||p.fragmentShader!==original.fragmentShader)return;
  p.uniforms[GAIN]=gain;p.vertexShader=probe.vertex;p.fragmentShader=probe.fragment;linked=true;
 };
 return {material,gain,still:()=>live&&alive(),currentDraw:()=>live&&alive()&&owner.mesh.geometry===g,linked:()=>linked,dispose(){if(live){live=false;gain.value=0;material.dispose();}}};
}
