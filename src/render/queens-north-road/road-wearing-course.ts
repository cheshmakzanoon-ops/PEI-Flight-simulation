type Span=readonly [number,number];
type XY=readonly [number,number];
type Leg=Readonly<{span:Span;p:XY;direction:XY;start:number}>;
type DrawPlan=Readonly<{rows:number;legs:readonly Leg[];protected:readonly Span[];origin:XY;collar:XY}>;
type ShaderText={vertexShader:string;fragmentShader:string};
const decl='peiNorthStreetCourseId';
export const NORTH_WEAR_GAIN='northRoadFinishGain';
const one=(s:string,a:string)=>s.split(a).length===2;
const axis=(v:readonly number[])=>'vec2('+v.map(t=>t.toFixed(8)).join(',')+')';
const good=(s:Span,max:number)=>s.every(Number.isSafeInteger)&&s[0]>=0&&s[1]<=max&&s[0]%3===0&&s[1]%3===0&&s[1]>s[0];
export function checkedCoverage(p:DrawPlan){
 return Number.isSafeInteger(p.rows)&&p.rows>0&&p.legs.length===2&&p.origin.every(Number.isFinite)&&p.collar.every(Number.isFinite)&&
 p.collar[0]>0&&p.collar[1]-p.collar[0]>28&&p.legs.every((l,i)=>good(l.span,p.rows)&&l.p.every(Number.isFinite)&&
  Math.abs(Math.hypot(...l.direction)-1)<1e-5&&Number.isFinite(l.start)&&l.start>=0&&
  (!i||p.legs[i-1].span[1]<=l.span[0])&&!p.protected.some(x=>x[0]<l.span[1]&&x[1]>l.span[0]))&&
 p.protected.every(s=>good(s,p.rows));
}
export function giveRoadWearingCourse({vertexShader:v,fragmentShader:f}:ShaderText,p:DrawPlan):ShaderText|undefined{
 if(!checkedCoverage(p)||v.includes(decl)||f.includes(decl)||!one(v,'#include <begin_vertex>')||
    !one(v,'#include <common>')||!one(f,'#include <common>')||!one(f,'#include <roughnessmap_fragment>')||
    !one(f,'float roadNoise(vec2 p){')||!f.includes('roadPaveAmount=roadPaveBlend*paveClass')||
    !f.includes('flat in vec2 vCrossingStyle;')||!v.includes('attribute float crossingSlot;'))return;
 const frame=p.legs.map(({span:[x,y]},i)=>'(gl_VertexID>='+x+'&&gl_VertexID<'+y+')?'+(i+1)+':').join('')+'0';
 const n=(x:number)=>x.toFixed(8);
 const station=p.legs.map(l=>'dot(uv-'+axis(l.p)+','+axis(l.direction)+')+'+n(l.start));
 const math=`
 flat in int ${decl};
 uniform float ${NORTH_WEAR_GAIN};
 float roadNoise(vec2 p);
 vec3 northWearingCourse(vec3 c,vec2 uv,float across,float edgePx,float px,float inherit){
  float meter=${decl}==1?${station[0]}:${station[1]};
  float collar=smoothstep(${n(p.collar[0])},${n(p.collar[0]+7.40)},meter)*
    (1.-smoothstep(${n(p.collar[1]-7.40)},${n(p.collar[1])},meter));
  float participation=clamp(${NORTH_WEAR_GAIN},0.,1.)*collar*(1.-smoothstep(4.5,8.3,px))*(1.-.80*clamp(inherit,0.,1.));
  if(participation<=0.)return c;
  vec2 o=uv-${axis(p.origin)};
  vec2 warp=vec2(roadNoise(o*.061+vec2(7.3,29.8)),roadNoise(o*.073+vec2(-17.7,8.2)))-.5;
  vec2 broad=mat2(.959,-.278,.278,.959)*(o+warp*7.6);
  float tint=roadNoise(broad*.075+vec2(7.1,13.));
  float weather=(roadNoise(broad*.139+vec2(4.0,-12.5))-.5)*(1.-smoothstep(1.53,5.10,px));
  float recent=smoothstep(.39,.73,roadNoise(broad*.109+vec2(20.1,25.5))+.12*weather);
  float aggregate=0.;
  if(px<.165)aggregate=(roadNoise(broad*33.7+.61)-.5)*(1.-smoothstep(.031,.165,px));
  float rim=smoothstep(.68,.96,abs(across)+(tint-.5)*.12)*(1.-smoothstep(.12,.61,edgePx));
  float dust=rim*smoothstep(.57,.81,roadNoise(broad*.189+vec2(2.1,-4.7)));
  vec3 fresh=c*vec3(.940,.960,.987);
  vec3 age=c*vec3(1.037,1.044,1.050);
  vec3 mixTone=mix(fresh,age,recent)*(.985+.343*(tint-.5)+.128*weather+.10*aggregate);
  mixTone=mix(mixTone,mixTone*vec3(1.079,1.023,.944),dust*.52);
  return mix(c,mixTone,participation);
 }
 `;
 const active=`
 if(${decl}>0&&abs(vRoadSurface.y-64./127.)<.0015&&vCrossingStyle.y<.5){
  diffuseColor.rgb=northWearingCourse(diffuseColor.rgb,vRoadWorld,vRoadSurface.x,edgePx,px,roadPaveAmount);
 }
 `;
 return {vertexShader:v.replace('#include <common>','#include <common>\nflat out int '+decl+';')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n'+decl+'='+frame+';'),
  fragmentShader:f.replace('#include <common>','#include <common>'+math)
   .replace('#include <roughnessmap_fragment>',active+'\n#include <roughnessmap_fragment>')};
}
