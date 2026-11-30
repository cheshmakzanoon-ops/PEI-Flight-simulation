/**
 * Detached paved-ribbon optical finish. No width/surface/paint jurisdiction,
 * games, texture acquisition, scene layout, or grade API.
 */
import {FrontSide,MeshStandardMaterial,REVISION,Vector2,type Material,type WebGLProgramParametersWithUniforms} from 'three';
import {asphaltAtlas,asphaltValue} from './asphalt-grain.ts';
export type V2=readonly [number,number];
export type RGB=readonly [number,number,number];
export type AsphaltChart=Readonly<{origin:V2;along:V2;across:V2;halfWidthM:number}>;
export type Gradients=Readonly<{dx:V2;dy:V2}>;
export const asphaltVersion='pei-single-ribbon-cut-dry-asphalt-v1';
export const roadA=Object.freeze([11,244,143] as const),roadB=Object.freeze([248,19,117] as const);
const clamp=(x:number)=>Math.max(0,Math.min(1,x)),mix=(x:number,y:number,t:number)=>x+(y-x)*t;
const s=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const dot=(x:V2,y:V2)=>x[0]*y[0]+x[1]*y[1];
function chartOK(x:AsphaltChart){
 return x.origin.length===2&&x.along.length===2&&x.across.length===2&&
  [...x.origin,...x.along,...x.across,x.halfWidthM].every(Number.isFinite)&&x.halfWidthM>=1&&x.halfWidthM<=10&&
  Math.abs(1-dot(x.along,x.along))<=2e-12&&Math.abs(1-dot(x.across,x.across))<=2e-12&&Math.abs(dot(x.along,x.across))<=2e-12;
}
export function chartPosition(x:AsphaltChart,p:V2):V2{
 if(!chartOK(x)||!p.every(Number.isFinite))throw Error('invalid asphalt chart');
 const Q:V2=[p[0]-x.origin[0],p[1]-x.origin[1]];
 return [dot(Q,x.along),dot(Q,x.across)];
}
/** CPU oracle for amounts, not a final lighting/display prediction. Grain channels are normalized. */
export function shadeRoadCPU(base:RGB,r0:number,st:V2,g:Gradients,h:number,gain:0|1,grain:readonly[number,number]=[.5,.5]){
 if((gain!==0&&gain!==1)||![...base,r0,...st,...g.dx,...g.dy,h,...grain].every(Number.isFinite)||!(h>=1&&h<=10))throw Error('bad asphalt evaluation input');
 const metre=Math.hypot(...g.dx,...g.dy),cross=Math.abs(g.dx[1])+Math.abs(g.dy[1]);
 const weight=gain*(1-s(.68,2.55,metre)),fine=1-s(.056,.187,metre),
  macro=1-s(.43,1.65,metre),rim=1-s(.065,.39,cross),[a,b]=st;
 const dist=h-Math.abs(b),limited=dist>=-.00005&&dist<.51;
 if(weight===0)return {rgb:base,rough:r0,weight,rail:0,stone:0,repair:0,distanceM:dist};
 const mat=asphaltValue(a*.189+5.7,b*.52+10.2,5359), washes=asphaltValue(a*.092-7.2,b*.24+2.9,71489),
  rain=asphaltValue(a*.370+2.2,b*.91-6.6,318699), front=asphaltValue(a*.287+(washes-.5)*.32-1.2,b*.122+4.6,794071);
 const repair=s(.54,.78,front)*s(.28,.67,rain)*(1.-s(.26,1.1,metre));
 const rail=limited?s(.007,.065,dist)*(1-s(.11,.51,dist))*rim*(.15+.69*s(.32,.82,rain*.64+washes*.36)):0;
 const stone=fine*(grain[0]-.50);
 const scalar=1+macro*((mat-.49)*.165+(washes-.5)*.098)-repair*.077+stone*.257;
 const matte:RGB=[.845,.94,1.147],gritty:RGB=[1.19,1.104,1.025];
 const rgb=base.map((c,i)=>mix(c,c*matte[i]*scalar*mix(1,gritty[i],rail),weight)) as unknown as RGB;
 return {rgb,rough:mix(r0,Math.min(1,r0+.067*(.21+.52*rail+.20*fine*grain[1])),weight),
  weight,rail,stone,repair,distanceM:dist};
}

export const ASF_HELPERS=`
varying vec2 sfRoadST;
uniform float sfRoadGain,sfRoadHalf,sfRoadWitness;
uniform vec2 sfRoadAlong,sfRoadAcross;
uniform sampler2D sfRoadGrain;
float sfHash(ivec2 c,uint seed){
 uvec2 q=uvec2(c);
 uint h=(q.x*1597334677u)^(q.y*3812015801u)^seed;
 h=(h^(h>>16u))*2146121005u;
 h=(h^(h>>15u))*2221713035u;
 return float((h^(h>>16u))>>8u)*(1.0/16777216.0);
}
float sfValue(vec2 p,uint seed){
 vec2 ip=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 ivec2 i=ivec2(ip);
 return mix(mix(sfHash(i,seed),sfHash(i+ivec2(1,0),seed),u.x),
            mix(sfHash(i+ivec2(0,1),seed),sfHash(i+ivec2(1,1),seed),u.x),u.y);
}
`;
export const ASF_COL=`
// Derivatives are established at the original color point, before any new divergence.
vec2 sfDx=dFdx(sfRoadST),sfDy=dFdy(sfRoadST);
float sfFoot=sqrt(dot(sfDx,sfDx)+dot(sfDy,sfDy));
float sfAcrossFoot=abs(sfDx.y)+abs(sfDy.y);
float sfAmt=sfRoadGain*(1.-smoothstep(.68,2.55,sfFoot));
float sfRoughAdd=0.;vec2 sfBump=vec2(0.);
const mat2 sfWarp = mat2(.8075581,-.5897883,.5897883,.8075581);
vec2 sfPrim=sfRoadST/3.2+vec2(.17,.39),sfSec=sfWarp*sfRoadST/4.197+vec2(.83,.267);
vec2 sfPdx=sfDx/3.2,sfPdy=sfDy/3.2,sfSdx=sfWarp*sfDx/4.197,sfSdy=sfWarp*sfDy/4.197;
if(sfAmt>0.){
 float s0=sfRoadST.x,t0=sfRoadST.y;
 float matte=sfValue(vec2(s0*.189+5.7,t0*.52+10.2),5359u);
 float washes=sfValue(vec2(s0*.092-7.2,t0*.24+2.9),71489u);
 float rain=sfValue(vec2(s0*.370+2.2,t0*.91-6.6),318699u);
 float front=sfValue(vec2(s0*.287+(washes-.5)*.32-1.2,t0*.122+4.6),794071u);
 float macro=1.-smoothstep(.43,1.65,sfFoot);
 float repair=smoothstep(.54,.78,front)*smoothstep(.28,.67,rain)*(1.-smoothstep(.26,1.1,sfFoot));
 float railDist=sfRoadHalf-abs(t0);
 // The two physical longitudinal source rails only. No archival crop-end shading.
 float rail=smoothstep(.007,.065,railDist)*(1.-smoothstep(.11,.51,railDist))*
  (1.-smoothstep(.065,.39,sfAcrossFoot))*(.15+.69*smoothstep(.32,.82,rain*.64+washes*.36));
 float stone=0.,pore=0.,fine=1.-smoothstep(.056,.187,sfFoot);
 if(fine>0.){
  vec4 A=textureGrad(sfRoadGrain,sfPrim,sfPdx,sfPdy);
  vec4 B=textureGrad(sfRoadGrain,sfSec,sfSdx,sfSdy);
  float m=.27+.46*smoothstep(.19,.82,matte*.38+washes*.62);
  stone=fine*(mix(A.r,B.r,m)-.50);pore=mix(A.a,B.a,m);
  vec2 u=(A.gb*255.-128.)/127.,v=(B.gb*255.-128.)/127.;
  sfBump=clamp(mix(u,transpose(sfWarp)*v,m),vec2(-1.),vec2(1.))*(fine*.063);
 }
 float level=1.+macro*((matte-.49)*.165+(washes-.5)*.098)-repair*.077+stone*.257;
 vec3 material=diffuseColor.rgb*vec3(.845,.94,1.147)*level*mix(vec3(1.),vec3(1.19,1.104,1.025),rail);
 diffuseColor.rgb=mix(diffuseColor.rgb,material,sfAmt);
 sfRoughAdd=.067*(.21+.52*rail+.20*fine*pore);
}
`;
export const ASF_NORMAL=`
if(sfAmt>0.&&dot(sfBump,sfBump)>0.){
 vec2 bump=sfRoadAlong*sfBump.x+sfRoadAcross*sfBump.y;
 vec3 d=mat3(viewMatrix)*vec3(bump.x,0.,bump.y);
 normal=normalize(normal+sfAmt*(d-normal*dot(normal,d)));
}
`;
export const ASF_ROUGH=`
if(sfAmt>0.)roughnessFactor=mix(roughnessFactor,min(1.,roughnessFactor+sfRoughAdd),sfAmt);
`;
function after(s:string,a:string,b:string){
 const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('noncanonical shader insertion: '+a);
 return s.slice(0,i+a.length)+'\n'+b+'\n'+s.slice(i+a.length);
}
export function spliceAsphalt(v:string,f:string,witness:boolean){
 const v2=after(after(v,'#include <common>',`varying vec2 sfRoadST;
 uniform vec2 sfRoadOrigin,sfRoadAlong,sfRoadAcross;`),'#include <begin_vertex>',`
 vec2 pSf=position.xz-sfRoadOrigin;
 sfRoadST=vec2(dot(pSf,sfRoadAlong),dot(pSf,sfRoadAcross));`);
 let f2=after(after(after(after(f,'#include <common>',ASF_HELPERS),'#include <color_fragment>',ASF_COL),
   '#include <normal_fragment_maps>',ASF_NORMAL),'#include <roughnessmap_fragment>',ASF_ROUGH);
 if(witness)f2=after(f2,'#include <dithering_fragment>',
  `if(abs(sfRoadWitness)>.5)gl_FragColor.rgb=sfRoadWitness>0.?vec3(11.,244.,143.)/255.:vec3(248.,19.,117.)/255.;`);
 return {vertexShader:v2,fragmentShader:f2};
}
const plain=()=>{
 const m=new MeshStandardMaterial({roughness:.92,vertexColors:true,metalness:0,side:FrontSide});
 return m;
};
export const seatedRoadOriginal=plain;
/** This owns its texture, unlike cloning a live inherited material with uniform textures. */
export function makeAsphaltFinish(chart:AsphaltChart,{witness=false}:{witness?:boolean}={}){
 if(REVISION!=='187'||!chartOK(chart))throw Error('unsupported asphalt carrier');
 const material=plain(),atlas=asphaltAtlas();
 material.name='PeiDetachedSeatedPavement';
 const u={
  sfRoadGain:{value:0},sfRoadWitness:{value:0},sfRoadGrain:{value:atlas.texture},
  sfRoadOrigin:{value:new Vector2(...chart.origin)},sfRoadAlong:{value:new Vector2(...chart.along)},
  sfRoadAcross:{value:new Vector2(...chart.across)},sfRoadHalf:{value:chart.halfWidthM},
 };
 material.customProgramCacheKey=()=>asphaltVersion+(witness?'-with-test-role-v1':'-production-shape-only');
 material.onBeforeCompile=(shader:WebGLProgramParametersWithUniforms)=>{
  const baked=spliceAsphalt(shader.vertexShader,shader.fragmentShader,witness);
  shader.vertexShader=baked.vertexShader;shader.fragmentShader=baked.fragmentShader;
  for(const key of Object.keys(u))if(Object.hasOwn(shader.uniforms,key))throw Error('asphalt uniform collision');
  Object.assign(shader.uniforms,u);
 };
 let retired=false;
 return {material,grain:atlas.texture,bytes:atlas.bytes,
  configure(gain:0|1,signed:-1|0|1=0){
   if(retired||(gain!==0&&gain!==1)||(signed!==-1&&signed!==0&&signed!==1)||(!witness&&signed!==0)||gain!==0&&signed!==0)throw Error('invalid asphalt optical mode');
   u.sfRoadGain.value=gain;u.sfRoadWitness.value=signed;
  },
  dispose(){if(retired)return;retired=true;atlas.texture.dispose();material.dispose();},
 };
}
export function exactRoadCarrierState(a:Material,b:Material){
 if(!(a instanceof MeshStandardMaterial&&b instanceof MeshStandardMaterial))return false;
 const fields=['alphaToCoverage','alphaTest','alphaHash','vertexColors','side','shadowSide','map','normalMap','roughnessMap','transparent',
 'opacity','metalness','roughness','depthTest','depthWrite','depthFunc','colorWrite','blending','blendEquation','blendSrc','blendDst',
 'blendEquationAlpha','blendSrcAlpha','blendDstAlpha','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','premultipliedAlpha',
 'clippingPlanes','clipIntersection','clipShadows','toneMapped','wireframe'] as const;
 return fields.every(key=>Object.is(a[key],b[key]))&&a.color.equals(b.color)&&a.emissive.equals(b.emissive)&&a.emissiveIntensity===b.emissiveIntensity;
}
