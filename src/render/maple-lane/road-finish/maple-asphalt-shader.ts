/** Authored asphalt response between signed stations on the original Maple Lane road. */
export const MAPLE=Object.freeze({
 rows:9258,start:1536,end:1578,position:'781b840e4e36db964e4cf2f54f00fb786b2e6521853222445d9e5a56a9a65423',
 span:'2a3c8e54eb2f619216253b9db73a2039fcad38509cd766bb66522f2f2cb0e5b1',
 model:Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,-32500,0,7500,1]),
 origin:Object.freeze([-33777.84393310547,6559.615539550781] as const),
 bend:Object.freeze([-117.4466552734375,36.68316650390625] as const),
 endPoint:Object.freeze([-162.7366943359375,54.468963623046875] as const)
});
export type ShaderPair=Readonly<{vertex:string;fragment:string}>;
type Scope=Readonly<{rows:number;model:ArrayLike<number>;positionSha:string;spanSha:string}>;
const line=(a:readonly number[])=>'vec2('+a.map(x=>x.toFixed(12)).join(',')+')';
const polyline=`
const vec2 mapleOrigin=${line(MAPLE.origin)};
const vec2 mapleBend=${line(MAPLE.bend)};
const vec2 mapleLast=${line(MAPLE.endPoint)};
`;
export const layers=String.raw`
 flat in highp int mapleLayerRow;
 uniform float mapleLayerGain;
 float roadNoise(vec2 p);

 // Independent fixed channel datum from the exact old two legs. Both endpoint
 // fades use continuous signed longitudinal axes, and the plan distance is a
 // continuous union, including the unchanged 0.20m stock miter discontinuity.
 vec3 mapleLayerChart(vec2 q){
  vec2 a=mapleBend,b=mapleLast-mapleBend;
  vec2 d0=normalize(a),d1=normalize(b);
  float m0=dot(q,d0),m1=dot(q-mapleBend,d1);
  vec2 nearA=q-d0*clamp(m0,0.,length(a));
  vec2 nearB=q-mapleBend-d1*clamp(m1,0.,length(b));
  float t=sqrt(min(dot(nearA,nearA),dot(nearB,nearB)));
  float s0=dot(q,d0),s1=dot(mapleLast-q,d1);
  return vec3(s0,s1,t);
 }
 // One coherent mineral color response, no patches drawn as polygons and no
 // lines, cracks, tyre stipple, extra paving, or inferred actual defect.
 vec3 mapleLayerPigment(vec3 old,vec2 q,vec3 chart,float crossPx,float px,out float outRough){
  vec2 along=normalize(mapleLast);
  vec2 off=vec2(along.y,-along.x);
  vec2 c=vec2(dot(q,along),dot(q,off));
  vec2 drift=vec2(roadNoise(c*vec2(.041,.19)+vec2(4.7,-2.1)),roadNoise(c*vec2(.060,.16)+vec2(-3.4,13.1)))-.5;
  vec2 w=c+drift*vec2(5.4,2.1);
  float broad=roadNoise(w*vec2(.053,.261)+vec2(11.1,5.7));
  float binder=roadNoise(w*vec2(.098,.411)+vec2(-8.2,3.0));
  float m=1.-smoothstep(1.15,4.6,px);
  float felsic=(roadNoise(c*vec2(.48,.81)+vec2(19.4,2.3))-.5)*m;
  float fines=(roadNoise(c*vec2(2.64,3.28)+vec2(-11.,17.2))-.5)*(1.-smoothstep(.11,.42,px));
  float age=smoothstep(.17,.845,.58*broad+.42*binder);
  float shoulder=smoothstep(1.73,2.77,chart.z+(broad-.5)*.32)*(1.-smoothstep(.50,1.37,crossPx));
  float dry=roadNoise(w*vec2(.119,.23)+vec2(13.9,-18.8));
  float dust=shoulder*(.04+.18*smoothstep(.30,.72,dry));
  vec3 neutral=vec3(dot(old,vec3(.2126,.7152,.0722)));
  vec3 binderTint=mix(old,neutral*vec3(.985,.997,1.020),.43);
  vec3 agedTint=mix(old,neutral*vec3(1.028,1.008,.967),.36);
  vec3 colour=mix(binderTint*.768,agedTint*1.248,age);
  colour*=1.+felsic*.121+fines*.107;
  colour=mix(colour,mix(colour,neutral*vec3(1.16,1.03,.88),.54),dust);
  // The lighter exposed aggregate remains matte. Fine texture is fully faded
  // by the ordinary chase scale and supplies no physical height or rough edge.
  outRough=clamp(.875+.089*age+.019*dry+.014*shoulder,.875,.988);
  return colour;
 }
`;
const once=(s:string,token:string,rep:string)=>s.split(token).length===2?s.replace(token,()=>rep):undefined;
export function composeMapleLayered(old:ShaderPair,scope:Scope):ShaderPair|undefined{
 const {rows,start,end,span,position,model}=MAPLE;
 if(rows!==scope.rows||position!==scope.positionSha||span!==scope.spanSha||scope.model.length!==16||
  !model.every((p,i)=>Object.is(p,scope.model[i]))||
  /mapleLayer|mapleWear|roadSeatDelta|crossingSlot|vSeatDisplaced|localRoadReceiver|vCrossingStyle/.test(old.vertex+old.fragment)||
  !old.vertex.includes('vRoadSurface=roadSurface;')||!old.vertex.includes('vRoadWorld=(modelMatrix*vec4(position,1.)).xz;')||
  !old.fragment.includes('float roadNoise(vec2 p){')||!old.fragment.includes('roadPaveAmount=roadPaveBlend*paveClass')||
  !old.fragment.includes('float px=length(fwidth(vRoadWorld));')||
  !old.fragment.includes('roughnessFactor=mix(roughnessFactor,roadPaveRough,roadPaveAmount);'))return;
 const v=once(old.vertex,'#include <common>','#include <common>\nflat out highp int mapleLayerRow;');
 const f=once(old.fragment,'#include <common>','#include <common>\n'+polyline+layers+
  '\n');
 const vs=v&&once(v,'#include <begin_vertex>','#include <begin_vertex>\nmapleLayerRow=(gl_VertexID>='+start+'&&gl_VertexID<'+end+')?1:0;');
 const colourAndRoughness=String.raw`
    diffuseColor.rgb=mix(diffuseColor.rgb,mapleCandidate,mapleBlend);
    mapleRoughGain=.89*mapleBlend;
 `;
 const fs=f&&once(f,'#include <roughnessmap_fragment>',String.raw`
  // Take cross-axis derivatives on both sides of the role boundary.
  float mapleWidthPx=fwidth(dot(vRoadWorld-mapleOrigin,normalize(vec2(mapleLast.y,-mapleLast.x))));
  float mapleGoal=.98,mapleRoughGain=0.;
  if(mapleLayerGain>0.&&mapleLayerRow==1&&abs(vRoadSurface.y-64./127.)<.0015){
   vec2 mapleQ=vRoadWorld-mapleOrigin;
   vec3 mapleField=mapleLayerChart(mapleQ);
   float mapleBlend=clamp(mapleLayerGain,0.,1.)*
    smoothstep(65.0,81.0,mapleField.x)*(1.-smoothstep(120.5,136.0,mapleField.x))*smoothstep(1.25,14.5,mapleField.y)*
    (1.-.80*clamp(roadPaveAmount,0.,1.))*(1.-smoothstep(5.0,12.0,px));
   if(mapleBlend>0.){
    // A small same-bank wash toward the old base attenuates regularly printed
    // two-track shading; neither the mapped edge nor the old normal is altered.
    vec3 mapleSubstrate=mix(diffuseColor.rgb,roadPaveBasis,.24*(1.-roadPaveAmount));
    vec3 mapleCandidate=mapleLayerPigment(mapleSubstrate,mapleQ,mapleField,mapleWidthPx,px,mapleGoal);
 `+colourAndRoughness+String.raw`
   }
  }
 #include <roughnessmap_fragment>
 `);
 const fin=fs&&once(fs,'#include <normal_fragment_begin>',String.raw`
  if(mapleRoughGain>0.)roughnessFactor=mix(roughnessFactor,mapleGoal,mapleRoughGain);
 #include <normal_fragment_begin>
 `);
 return vs&&fin?{vertex:vs,fragment:fin}:undefined;
}
