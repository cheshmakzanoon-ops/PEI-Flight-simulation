/** Detached injection source. Its physical program and candidate route are not verified. */
import {eastRun}from './wearing-course.ts';
import{eastRoadSource}from'./exact-road-slice.ts';
type Pair=Readonly<{vertex:string;fragment:string}>;
type Proof=Readonly<{rowCount:number;position:string;span:string;model:readonly number[]}>;
const vec=(v:readonly number[])=>'vec2('+v.map(x=>x.toFixed(12)).join(',')+')';
const only=(s:string,n:string,w:string)=>s.split(n).length===2?s.replace(n,()=>w):undefined;
const centre='const vec2 peiEastStart='+vec(eastRun.start)+';\nconst vec2 peiEastEnd='+vec(eastRun.end)+';';
const shader=`
flat in highp int peiEastRow;
uniform float peiEastCourseGain;
float roadNoise(vec2 p);
${centre}
vec4 peiEastCourse(vec3 base,vec2 p,float worldPx,float crossPx,float d,out float rough){
 rough=1.;
 if(peiEastRow!=1||peiEastCourseGain<=0.||worldPx>=4.4||d>=350.)return vec4(base,0.);
 vec2 axis=normalize(peiEastEnd-peiEastStart),e=p-peiEastStart;
 float L=length(peiEastEnd-peiEastStart),u=dot(e,axis),v=dot(e,vec2(-axis.y,axis.x));
 if(u<=0.||u>=L||abs(v)>2.825)return vec4(base,0.);
 float blend=smoothstep(2.,9.2,u)*smoothstep(2.,9.2,L-u)*(1.-smoothstep(205.,350.,d))*
  (1.-smoothstep(1.2,4.4,worldPx))*.88*clamp(peiEastCourseGain,0.,1.);
 if(blend<=0.)return vec4(base,0.);
 float flow=(roadNoise(vec2(u*.048+7.6,v*.29-4.1))-.5)*4.8;
 float vein=roadNoise(vec2((u+flow)*.064,v*.31+11.));
 float age=smoothstep(.18,.86,.62*vein+.38*roadNoise(vec2(u*.108+17.,v*.43+5.)));
 float stipple=0.,fine=0.;
 if(worldPx<1.35)stipple=(roadNoise(vec2(u*.62,v*.86+12.))-.5)*(1.-smoothstep(.21,1.35,worldPx));
 if(worldPx<.38)fine=(roadNoise(vec2(u*3.2+1.5,v*4.6))-.5)*(1.-smoothstep(.085,.38,worldPx));
 float weather=smoothstep(1.70,2.61,abs(v)+(vein-.5)*.36)*(1.-smoothstep(.38,1.30,crossPx));
 float fines=weather*(.13+.095*roadNoise(vec2(u*.14-3.,v*.42)));
 float gray=dot(base,vec3(.2126,.7152,.0722));
 vec3 aged=base*(.795+.422*age)*(1.+.15*stipple+.10*fine);
 vec3 author=mix(aged,.55*aged+.45*gray*vec3(1.12,.995,.866),fines);
 rough=.863+.091*age+.021*weather;
 return vec4(author,blend);
}`;
export function composeEastCourse(base:Pair,pin:Proof):Pair|undefined{
 if(pin.rowCount!==eastRoadSource.rowCount||pin.position!==eastRoadSource.position||pin.span!==eastRoadSource.span||
  pin.model.length!==16||!eastRoadSource.model.every((x,i)=>Object.is(x,pin.model[i]))||
  /peiEastCourse|peiEastRow|mapleLayer|crossingSlot|vSeatDisplaced|localRoadReceiver|vCrossingStyle/.test(base.vertex+base.fragment)||
  !base.vertex.includes('vRoadWorld=(modelMatrix*vec4(position,1.)).xz;')||
  !base.fragment.includes('float roadNoise(vec2 p){')||
  !base.fragment.includes('float px=length(fwidth(vRoadWorld));'))return;
 const main=only(base.vertex,'#include <common>','#include <common>\nflat out highp int peiEastRow;');
 const v=main&&only(main,'#include <begin_vertex>','#include <begin_vertex>\npeiEastRow=(gl_VertexID>='+
   eastRun.first+'&&gl_VertexID<'+eastRun.limit+')?1:0;');
 const decl=only(base.fragment,'#include <common>','#include <common>\n'+shader+'\n');
 // Before the next stage consumes albedo, but after the original paving
 // grade, drive the conventional standard BRDF with the neutral response.
 const f=decl&&only(decl,'#include <roughnessmap_fragment>',`
#include <roughnessmap_fragment>
float peiEastRoughness=1.;
vec2 peiEastNormal=normalize(peiEastEnd-peiEastStart);
float peiEastFoot=fwidth(dot(vRoadWorld,vec2(-peiEastNormal.y,peiEastNormal.x)));
float peiEastDistance=distance(cameraPosition.xz,vRoadWorld);
vec4 peiEastFinish=peiEastCourse(diffuseColor.rgb,vRoadWorld,px,peiEastFoot,peiEastDistance,peiEastRoughness);
if(peiEastFinish.a>0.)diffuseColor.rgb=mix(diffuseColor.rgb,peiEastFinish.rgb,peiEastFinish.a);
`);
 const tail='roughnessFactor=mix(roughnessFactor,roadPaveRough,roadPaveAmount);';
 const final=f&&only(f,tail,tail+'\nif(peiEastFinish.a>0.)roughnessFactor=mix(roughnessFactor,peiEastRoughness,.83*peiEastFinish.a);');
 return v&&final?{vertex:v,fragment:final}:undefined;
}
