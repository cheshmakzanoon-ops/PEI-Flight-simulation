import {Color,DoubleSide,LessEqualDepth,MeshStandardMaterial} from 'three';

/** Broadway west path: original surfacing illustration, not a material survey.
 * Source "walkUVLab.y" is chainage in metres plus phase, not normalized UV.
 * Literal limits are the two Float32 extrema of the previously authenticated
 * 174-vertex P/N/UV/role tuple. No crossed side, inferred joint or curb. */
export const WEATHERED_ID='broadway-west-opaque-weathered-aggregate-v2';
export const WEATHERED_PLAN=Object.freeze({
 stationUV0:2.880467176437378,stationUV1:165.8791046142578,halfWidth:Math.fround(.675),
 bodyHex:0x605b53,terminalHex:0x514e43,
 endM:[9,11.5] as const, fadeCycles:[.16,.50] as const, crossFadeM:[.13,.37] as const,
 // Each row is a continuous affine map from (cross-m, station-m). Distinct
 // rotations/phase offsets avoid aligning material variation into stripes.
 wide:[.30,.135,17.6,-.26,.098,-11.4] as const,
 patch:[.91,-.482,-25.3,.58,.617,9.7] as const,
 mineral:[9.9,4.7,-3.18,-4.1,10.1,23.71] as const,
 amplitudes:[.211,.082,.042] as const,
 edgeMix:.037,sideMix:.055,terminalDrift:.039,
});
const P=WEATHERED_PLAN;
const fmt=(x:number)=>Number.isInteger(x)?x.toFixed(1):String(x);
export const WEATHERED_BODY=new Color(P.bodyHex).toArray() as [number,number,number];
const terminal=new Color(P.terminalHex).toArray() as [number,number,number];
const field=(key:string,a:typeof P.wide|typeof P.patch|typeof P.mineral)=>
 `vec2 ${key}=vec2(${fmt(a[0])}*m.x+${fmt(a[1])}*m.y+${fmt(a[2])},${fmt(a[3])}*m.x+${fmt(a[4])}*m.y+${fmt(a[5])});`.replaceAll('+-','-');

export const WEATHERED_VERTEX_DECLARATIONS=`
 attribute vec2 walkUVLab;
 attribute vec3 walkRoleLab;
 varying vec2 bwyV2UV;
 varying vec3 bwyV2Role;
`;
export const WEATHERED_VERTEX_BINDINGS=`
 bwyV2UV=walkUVLab;
 bwyV2Role=walkRoleLab;
`;
export const WEATHERED_FRAGMENT_DECLARATIONS=`
 varying vec2 bwyV2UV;
 varying vec3 bwyV2Role;
 float bwyV2Hash(ivec2 q){
   uint n=uint(q.x)*0x85ebca6bu ^ uint(q.y)*0xc2b2ae35u ^ 0x9e3779b9u;
   n=(n^(n>>16u))*0x7feb352du;
   n=(n^(n>>15u))*0x846ca68bu;
   return float((n^(n>>16u))>>8u)/16777216.0;
 }
 float bwyV2Patch(vec2 z){
   ivec2 a=ivec2(floor(z));vec2 t=fract(z);t=t*t*(3.0-2.0*t);
   return mix(mix(bwyV2Hash(a),bwyV2Hash(a+ivec2(1,0)),t.x),
              mix(bwyV2Hash(a+ivec2(0,1)),bwyV2Hash(a+ivec2(1)),t.x),t.y)-0.5;
 }
 float bwyV2Foot(vec2 z){return max(z.x,z.y);}
 float bwyV2Filtered(vec2 q,float pixels){
   float weight=1.0-smoothstep(${P.fadeCycles.map(fmt).join(',')},pixels);
   if(weight<=0.0)return 0.0;
   return bwyV2Patch(q)*weight;
 }
 vec3 bwyV2Weathered(vec3 body,vec2 uv,vec3 role){
   vec2 m=vec2(uv.x*role.z,uv.y-${fmt(P.stationUV0)});
   ${field('q0',P.wide)}
   ${field('q1',P.patch)}
   ${field('q2',P.mineral)}
   // All derivatives are evaluated before footprint filtering or role tests.
   vec2 w0=fwidth(q0),w1=fwidth(q1),w2=fwidth(q2);
   float across=fwidth(m.x);
   float broad=bwyV2Filtered(q0,bwyV2Foot(w0));
   float bwyMidField=bwyV2Filtered(q1,bwyV2Foot(w1));
   float mineral=bwyV2Filtered(q2,bwyV2Foot(w2));
   float edge=mix(0.30,smoothstep(0.45,role.z,abs(m.x)),
     1.0-smoothstep(${P.crossFadeM.map(fmt).join(',')},across));
   float stationCore=smoothstep(0.0,${fmt(P.endM[0])},m.y)*
     smoothstep(0.0,${fmt(P.endM[1])},${fmt(P.stationUV1)}-uv.y);
   float finish=1.0+${fmt(P.amplitudes[0])}*broad+${fmt(P.amplitudes[1])}*bwyMidField+${fmt(P.amplitudes[2])}*mineral
      -${fmt(P.edgeMix)}*edge-${fmt(P.sideMix)}*step(0.5,role.y);
   vec3 dusty=vec3(${terminal.map(fmt).join(',')})*(1.0+${fmt(P.terminalDrift)}*broad);
   return mix(dusty,body*finish,stationCore);
 }
`;
export const WEATHERED_FINISH=`
 diffuseColor.rgb=bwyV2Weathered(diffuseColor.rgb,bwyV2UV,bwyV2Role);
`;

function injected(src:string,anchor:string,addition:string){
 const k=src.indexOf(anchor);
 if(k<0||k!==src.lastIndexOf(anchor))throw Error('Broadway V2 requires one literal MeshStandard '+anchor);
 return src.replace(anchor,anchor+addition);
}
export function makeBroadwayWeatheredV2(){
 const m=new MeshStandardMaterial({color:P.bodyHex,roughness:.96,metalness:0,side:DoubleSide,
  transparent:false,opacity:1,depthTest:true,depthWrite:false,depthFunc:LessEqualDepth});
 m.name=WEATHERED_ID;
 m.customProgramCacheKey=()=>WEATHERED_ID;
 m.onBeforeCompile=s=>{
  s.vertexShader=injected(injected(s.vertexShader,'#include <common>',WEATHERED_VERTEX_DECLARATIONS),
   '#include <begin_vertex>',WEATHERED_VERTEX_BINDINGS);
  s.fragmentShader=injected(injected(s.fragmentShader,'#include <common>',WEATHERED_FRAGMENT_DECLARATIONS),
   '#include <color_fragment>',WEATHERED_FINISH);
 };
 return m;
}
export function weatheredSourceMatches(vertex:string,fragment:string){
 // WebGL material preamble/include expansion is Three's original. These are
 // our complete, literal additions, not a comment/key masquerading as proof.
 return vertex.includes(WEATHERED_VERTEX_DECLARATIONS)&&vertex.includes(WEATHERED_VERTEX_BINDINGS)&&
  fragment.includes(WEATHERED_FRAGMENT_DECLARATIONS)&&fragment.includes(WEATHERED_FINISH)&&
  !fragment.includes('bwyShapeR')&&!fragment.includes('diffuseColor.rgb*=wear*');
}

type D2=Readonly<{ddx:readonly [number,number];ddy:readonly [number,number]}>;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const mix=(a:number,b:number,k:number)=>a+(b-a)*k;
const h=(x:number,y:number)=>{
 let n=Math.imul(x,0x85ebca6b)^Math.imul(y,0xc2b2ae35)^0x9e3779b9;
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>8)/16777216;
};
function noise(x:number,y:number){
 const a=Math.floor(x),b=Math.floor(y),u=ease(0,1,x-a),v=ease(0,1,y-b);
 return mix(mix(h(a,b),h(a+1,b),u),mix(h(a,b+1),h(a+1,b+1),u),v)-.5;
}
/** Numeric author mirror; analytic acceptance tests only, no GL/image parity
 * is inferred from this double-precision color/derivative function. */
export function evaluateWeatheredV2(stationUv:number,acrossM:number,side:boolean,d:D2){
 if(![stationUv,acrossM,...d.ddx,...d.ddy].every(Number.isFinite))throw Error('nonfinite Broadway material sample');
 const s=stationUv-P.stationUV0,x=acrossM;
 const core=ease(0,P.endM[0],s)*ease(0,P.endM[1],P.stationUV1-stationUv);
 const octave=(a:typeof P.wide|typeof P.patch|typeof P.mineral)=>{
  const w=(j:number)=>Math.abs(a[j]*d.ddx[0]+a[j+1]*d.ddx[1])+Math.abs(a[j]*d.ddy[0]+a[j+1]*d.ddy[1]);
  const weight=1-ease(...P.fadeCycles,Math.max(w(0),w(3)));
  return {weight,value:weight===0?0:weight*noise(a[0]*x+a[1]*s+a[2],a[3]*x+a[4]*s+a[5])};
 };
 const [a,b,c]=[octave(P.wide),octave(P.patch),octave(P.mineral)];
 const edge=mix(.30,ease(.45,P.halfWidth,Math.abs(x)),1-ease(...P.crossFadeM,Math.abs(d.ddx[0])+Math.abs(d.ddy[0])));
 const k=1+P.amplitudes[0]*a.value+P.amplitudes[1]*b.value+P.amplitudes[2]*c.value-P.edgeMix*edge-P.sideMix*Number(side);
 const rgb=WEATHERED_BODY.map((v,i)=>mix(terminal[i]*(1+P.terminalDrift*a.value),v*k,core));
 return {core,rgb,weights:[a.weight,b.weight,c.weight]};
}
