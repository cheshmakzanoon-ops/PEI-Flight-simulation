/** OFF-SCENE source-only. Sits after inherited near aggregate at the old alpha. */
export const KEY='pei-road-surface-v3-pavement|mapped-aggregate-b1';
export const SPAN=Object.freeze({local:[-1286.0551333230833,-492.55856365384534],
 axis:[.9697198055544793,-.24422018490571776],start:18,end:104.0182789199948,lo:3882,hi:3906});
const V='#include <begin_vertex>',C='#include <common>',F='#include <roughnessmap_fragment>';
const exact=(a:string,b:string)=>a.split(b).length===2;
export function replaceAsphaltColorOnly(v:string,f:string){
 if(!exact(v,V)||!exact(v,C)||!exact(f,C)||!exact(f,F)||
    !v.includes('roadSurface')||!f.includes('vRoadWorld')||
    !f.includes('roadPaveAmount')||f.includes('OL_REBUILT_DRY'))return;
 const gl=`
  uniform float olAsphaltRecoveredGain;
  varying vec2 olAsphaltRecoveredUV;
  varying float olAsphaltRecoveredRole;
  float olAHash(vec2 a){
   vec3 x=fract(a.xyx*vec3(.10913,.11724,.09711));
   x+=dot(x,x.yzx+17.551);
   return fract((x.x+x.y)*x.z);
  }
  float olANoise(vec2 p){
   vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
   return mix(mix(olAHash(i),olAHash(i+vec2(1.,0.)),s.x),
     mix(olAHash(i+vec2(0.,1.)),olAHash(i+vec2(1.,1.)),s.x),s.y);
  }
  float olABloom(vec2 p,vec2 dx,vec2 dy,vec2 center,vec2 size){
   vec2 n=(p-center)/size;
   float lengthN=max(length(n),.0001);
   vec2 direction=n/(lengthN*size);
   float footprint=abs(dot(dx,direction))+abs(dot(dy,direction));
   float d=max(footprint,.09);
   return 1.-smoothstep(.75-d*.48,1.17+d*.48,lengthN);
  }
 `;
 return {vertex:v.replace(C,`${C}\n/* OL_REBUILT_DRY */\n varying vec2 olAsphaltRecoveredUV; varying float olAsphaltRecoveredRole;`).replace(V,`${V}
  vec2 olLP=position.xz-vec2(${SPAN.local.join(',')});
  const vec2 olLA=vec2(${SPAN.axis.join(',')});
  olAsphaltRecoveredUV=vec2(dot(olLP,olLA),dot(olLP,vec2(-olLA.y,olLA.x)));
  olAsphaltRecoveredRole=(gl_VertexID>=${SPAN.lo}&&gl_VertexID<${SPAN.hi}&&abs(roadSurface.y-64./127.)<.0004)?1.:0.;`),
 fragment:f.replace(C,`${C}\n/* OL_REBUILT_DRY */\n${gl}`).replace(F,`
  vec2 olUV=olAsphaltRecoveredUV;
  vec2 olDX=dFdx(olUV),olDY=dFdy(olUV);
  float olFoot=max(length(olDX),length(olDY));
  if(olAsphaltRecoveredGain>0.&&olAsphaltRecoveredRole>.5){
   float xs=olUV.x;
   float along=smoothstep(18.,25.6,xs)*(1.-smoothstep(95.61,104.0182789,xs));
   float edge=1.-smoothstep(.65,.90,abs(vRoadSurface.x));
   float coverage=1.-smoothstep(2.65,5.1,olFoot);
   float dry=olANoise(olUV/vec2(16.3,4.64)+vec2(2.58,.89))-.5;
   float mixA=olABloom(olUV,olDX,olDY,vec2(42.6,-.82),vec2(13.5,2.09));
   float mixB=olABloom(olUV,olDX,olDY,vec2(79.2,.94),vec2(10.7,1.69));
   float breakup=.78+.22*olANoise(olUV/vec2(4.7,2.63)+vec2(17.3,2.54));
   float neutralWeight=along*edge*coverage*clamp(olAsphaltRecoveredGain,0.,1.);
   vec3 tone=vec3(1.+(.14*dry-.076*mixA*breakup+.048*mixB)*neutralWeight);
   tone*=mix(vec3(1.),vec3(.985,.996,1.013),mixA*neutralWeight*.5);
   diffuseColor.rgb*=tone;
  }
  ${F}`)};
}
