type V=[number,number];type Span={part:number,bounds:readonly [number,number],source:readonly [number,number,number,number,number]};
const bank=[[3204,3222],[3222,3240],[3240,3246]];
const origin:V=[-7180.37296579256,4836.618754131347];
const fixed=(x:number)=>x.toFixed(9);
const vec=(x:readonly number[])=>'vec2('+x.map(fixed).join(', ')+')';
const heading=(p:Span['source'])=>{
 const x=p[2]-p[0],z=p[3]-p[1],n=Math.hypot(x,z);return [x/n,z/n];
};
const once=(s:string,old:string,x:string)=>s.split(old).length===2?s.replace(old,()=>x):undefined;
/** Detached material candidate only. No paint, geometry, curb, markings, width or traversal changes. */
export function composeHarbourviewDryWear(v:string,f:string,n:number,parts:readonly Span[]){
 if(n!==5694||parts.length!==3||v.includes('peiHarbourDryStock')||f.includes('peiHarbourDryStock')||
    v.includes('crossingSlot')||v.includes('roadSeatDelta')||f.includes('buildingShadowReceiver')||
    !f.includes('float roadNoise(vec2 p)')||!f.includes('roadPaveAmount=roadPaveBlend*paveClass'))return;
 for(let i=0;i<3;i++){
  const q=parts[i],s=q.source,len=Math.hypot(s[2]-s[0],s[3]-s[1]);
  if(q.part!==i||q.bounds.some((a,j)=>a!==bank[i][j])||s.length!==5||!s.every(Number.isFinite)||
     s[4]!==9||(i===2?len<15||len>18:len<70||len>80)||
     (i>0&&(s[0]!==parts[i-1].source[2]||s[1]!==parts[i-1].source[3])))return;
 }
 if(parts[0].source[0]!==origin[0]||parts[0].source[1]!==origin[1])return;
 const first=parts[0].source,last=parts[2].source;
 const begin=vec(heading(first)),end=vec(heading(last)),exit=vec(last.slice(2,4));
 const masked=once(v,'#include <common>','#include <common>\nflat out int peiHarbourDryStock;');
 const vs=masked&&once(masked,'#include <begin_vertex>',`#include <begin_vertex>
 peiHarbourDryStock=gl_VertexID>=3204&&gl_VertexID<3246?1:0;`);
 const armed=once(f,'#include <common>','#include <common>\nflat in int peiHarbourDryStock;\nuniform float peiHarbourWearGain;');
 const fs=armed&&once(armed,'#include <roughnessmap_fragment>',`
 float harbourFilter=length(fwidth(vRoadWorld));
 if(peiHarbourDryStock==1 && paveClass>.99){
  // Cross-section is the already emitted road lane. A continuous game-space
  // field avoids independent patterns at the three source segment joins.
  vec2 dw=vRoadWorld-vec2(${origin.join(',')});
  float ft=harbourFilter;
  float broad=1.-smoothstep(3.1,9.0,ft);
  float fine=1.-smoothstep(.68,2.7,ft);
  float offAxis=abs(vRoadSurface.x);
  float fromButt=dot(dw,${begin});
  float toButt=dot(${exit}-vRoadWorld,${end});
  // Signed projections are constant across each original butt cross-section.
  float join=smoothstep(3.7,5.5,fromButt)*smoothstep(3.0,5.5,toButt);
  float amount=clamp(peiHarbourWearGain,0.,1.)*broad*join*(1.-.66*clamp(roadPaveAmount,0.,1.));
  float mass=(roadNoise(dw*.079+vec2(7.33,11.22))-.5);
  float detail=(roadNoise(dw*.41+vec2(-1.31,23.27))-.5);
  float roadRim=smoothstep(.62,.97,offAxis)*(1.-smoothstep(.16,.59,edgePx));
  float edgeWeather=roadRim*smoothstep(.19,.81,roadNoise(dw*.159+vec2(10.9,4.8)));
  float neutral=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
  vec3 mid=mix(diffuseColor.rgb,vec3(neutral)*vec3(.962,.994,1.020),.32);
  mid*=1.+.21*mass+.091*detail*fine;
  vec3 edgeRoad=mix(mid,vec3(.153,.137,.117)*(1.+.20*mass),.22*edgeWeather);
  diffuseColor.rgb=mix(diffuseColor.rgb,edgeRoad,amount);
 }
 #include <roughnessmap_fragment>`);
 return vs&&fs?{vertex:vs,fragment:fs}:undefined;
}
