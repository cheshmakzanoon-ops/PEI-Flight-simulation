/** Live-road calibration of the earlier matte studio treatment; not a studio material transplant. */
export const roadLane='pei-kensington-live-paved-matte-v1';
export const first=1914,end=1938;
export const isSelectedTriangle=(i:number)=>Number.isInteger(i)&&i>=638&&i<646;
export const ROW_SELECT=`
vec2 krLocal=position.xz-krOrigin;
krMetres=vec2(dot(krLocal,krAlong),dot(krLocal,krAcross));
krSelected=int(gl_VertexID>=1914&&gl_VertexID<1938);`;
export const VDECL=`
flat varying int krSelected;
varying vec2 krMetres;
uniform vec2 krOrigin,krAlong,krAcross;`;
export const FDECL=`
flat varying int krSelected;
varying vec2 krMetres;
uniform float krGain;
`;
export const DERIV=`
vec2 krPixel=vec2(0.);float krMix=0.;
if(krGain>0.){
 vec2 krDX=dFdx(krMetres),krDY=dFdy(krMetres);
 krPixel=vec2(sqrt(dot(krDX,krDX)+dot(krDY,krDY)),abs(krDX.y)+abs(krDY.y));
}`;
export const COLOUR=`
if(krGain>0.&&krSelected==1&&abs(vRoadSurface.y-(64./127.))<.00007){
 float s=krMetres.x,t=krMetres.y;
 float extent=smoothstep(-28.,-20.,s)*(1.-smoothstep(21.,32.,s));
 float proximity=(1.-smoothstep(115.,186.,length(vViewPosition)));
 float footprint=1.-smoothstep(.66,2.5,krPixel.x);
 krMix=krGain*extent*proximity*footprint;
 if(krMix>0.){
  // From the studio's metric fields; actual existing stock pavement/granite
  // photometry and high-band relief remain primary rather than being stacked.
  float mat=roadNoise(vec2(s*.189+5.7,t*.52+10.2));
  float wash=roadNoise(vec2(s*.092-7.2,t*.24+2.9));
  float rain=roadNoise(vec2(s*.370+2.2,t*.91-6.6));
  float repair=smoothstep(.54,.78,roadNoise(vec2(s*.287+(wash-.5)*.32-1.2,t*.122+4.6)))*
    smoothstep(.28,.67,rain)*(1.-smoothstep(.26,1.1,krPixel.x));
  float inside=(1.-smoothstep(.14,.72,(1.-abs(vRoadSurface.x))*3.599985))*
    smoothstep(.008,.056,(1.-abs(vRoadSurface.x))*3.599985)*
    (1.-smoothstep(.068,.46,krPixel.y))*(.20+.53*smoothstep(.23,.8,rain*.64+wash*.36));
  float level=1.+(1.-smoothstep(.43,1.63,krPixel.x))*(.109*(mat-.5)+.052*(wash-.5))-.05*repair;
  vec3 liveBase=diffuseColor.rgb;
  vec3 grade=liveBase*vec3(.879,.950,1.106)*level*mix(vec3(1.),vec3(1.1,1.054,1.006),inside);
  // Where the inherited certified pavement layer actually contributes,
  // compress its authored modulation modestly; retain its texture and normal.
  float transfer=mix(.78,.54,clamp(roadPaveAmount,0.,1.));
  diffuseColor.rgb=mix(liveBase,grade,krMix*transfer);
 }
}`;
export const SMALL_ROUGH=`
if(krMix>0.)roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.965),.38*krMix);
`;
const A_ROUGH='if(roadPaveAmount>.0001)roughnessFactor=mix(roughnessFactor,roadPaveRough,roadPaveAmount);';
const A_BODY='void main() {',A_WORLD='vRoadWorld=(modelMatrix*vec4(position,1.)).xz;';
export const vertexSplices=Object.freeze([VDECL,ROW_SELECT]),fragmentSplices=Object.freeze([FDECL,DERIV,COLOUR,SMALL_ROUGH]);
function append(s:string,k:string,v:string,before=false){
 const i=s.indexOf(k);if(i<0||i!==s.lastIndexOf(k))throw Error('road source anchor differs: '+k);
 const cut=i+(before?0:k.length);return s.slice(0,cut)+'\n'+v+'\n'+s.slice(cut);
}
export function graftLiveRoad(v:string,f:string,expanded=false){
 if(!v.includes(A_WORLD)||!v.includes('vRoadSurface=roadSurface;')||!f.includes('uniform float roadPaveBlend;')||
    !f.includes('uniform float aggregateGain,aggregateEyeAGL;')||!f.includes('roadPaveNormal=vec3(tangent.x,0.,tangent.y)')||
    f.includes('roadSeatGain')||f.includes('victoriaMarker')||f.includes('localRoadReceiver')||f.includes('crossingSlot')||
    (expanded&&(!f.includes('#define DOUBLE_SIDED')||!f.includes('#define ALPHA_TO_COVERAGE'))))throw Error('not exact ordinary supported road shader family');
 v=append(append(v,A_BODY,VDECL,true),A_WORLD,ROW_SELECT);
 f=append(append(append(append(f,A_BODY,FDECL,true),A_BODY,DERIV),expanded?'float roughnessFactor = roughness;':'#include <roughnessmap_fragment>',COLOUR,true),
  A_ROUGH,SMALL_ROUGH);
 return {vertexShader:v,fragmentShader:f};
}
/** Independent author safety pre-screen for the final composition, not a raster estimate. */
const sat=(t:number)=>Math.min(1,Math.max(0,t)),mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const sm=(l:number,h:number,v:number)=>{const z=sat((v-l)/(h-l));return z*z*(3-2*z);};
type V3=readonly[number,number,number];
export function liveRoadSample(old:V3,priorRough:number,firstVertex:number,station:number,scaledSNORM:number,meters:number,foot:number,acrossFoot:number,
 gain:0|1,stockPaveAmount:number,fields:readonly[number,number,number,number],snormEdge=0){
 if(![...old,priorRough,station,scaledSNORM,meters,foot,acrossFoot,gain,stockPaveAmount,snormEdge,...fields].every(Number.isFinite))throw Error('invalid authored sample');
 const [m,w,r,p]=fields;
 if(gain!==1||firstVertex%3!==0||!isSelectedTriangle(firstVertex/3)||(Math.abs(scaledSNORM-64/127)>=.00007))
  return {rgb:old,rough:priorRough,use:0};
 const a=(sm(-28,-20,station)*(1-sm(21,32,station)))*(1-sm(115,186,meters))*(1-sm(.66,2.5,foot));
 if(a===0)return {rgb:old,rough:priorRough,use:0};
 const repair=sm(.54,.78,p)*sm(.28,.67,r)*(1-sm(.26,1.1,foot));
 const level=1+(1-sm(.43,1.63,foot))*(.109*(m-.5)+.052*(w-.5))-.05*repair;
 const d=(1-Math.abs(snormEdge))*3.599985;
 const inner=(1-sm(.14,.72,d))*sm(.008,.056,d)*(1-sm(.068,.46,acrossFoot))*(.20+.53*sm(.23,.80,r*.64+w*.36));
 const pigment=[.879,.950,1.106],edge=[1.1,1.054,1.006];
 const t=a*mix(.78,.54,sat(stockPaveAmount));
 return {rgb:old.map((v,i)=>mix(v,v*pigment[i]*level*mix(1,edge[i],inner),t)),rough:mix(priorRough,Math.max(priorRough,.965),.38*a),use:a};
}
