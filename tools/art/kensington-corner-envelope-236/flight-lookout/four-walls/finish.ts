import type {MeshStandardMaterial}from'three';
import {COLORS}from'./design.ts';

const vec=(x:readonly number[])=>'vec3('+x.map(m=>m.toFixed(5)).join(',')+')';
const axis=(x:readonly number[])=>'vec2('+x.map(m=>m.toFixed(5)).join(',')+')';
const palette=COLORS.map((a,i)=>`
 if(ptOwner<${i+0.5}&&ptOwner>${i-0.5}){
  ptSkin=${vec(a.skin)};ptTrim=${vec(a.trim)};ptBase=${vec(a.base)};ptRecess=${vec(a.recess)};
  ptPane=${vec(a.pane)};ptSky=${vec(a.sky)};ptBands=${axis(a.bands)};
  ptPitch=${a.pitch.toFixed(6)};ptPhase=${a.phase.toFixed(6)};
 }`).join('\n');
const vDecl=`
attribute vec4 ptFacadeChart,ptJoineryChart;
varying vec4 ptFacade,ptJoint;
varying vec3 ptPosition;`;
const fDecl=`
varying vec4 ptFacade,ptJoint;
varying vec3 ptPosition;
float ptBand(float p,float footprint,float lo,float hi){
 float d=max(0.0001,footprint);
 return clamp((min(p+d*.5,hi)-max(p-d*.5,lo))/d,0.,1.);
}
float ptPeriodicIntegral(float p,float a,float b){return floor(p)*(b-a)+clamp(fract(p)-a,0.,b-a);}
float ptCourse(float p,float footprint,float a,float b){
 float d=max(.0001,footprint);
 return clamp((ptPeriodicIntegral(p+d*.5,a,b)-ptPeriodicIntegral(p-d*.5,a,b))/d,0.,1.);
}
float ptHash(vec2 s){
 vec3 q=fract(vec3(s.xyx)*vec3(.1051,.1063,.0937));
 q+=dot(q,q.yzx+33.16);
 return fract((q.x+q.y)*q.z);
}
float ptNoise(vec2 p){
 vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
 return mix(mix(ptHash(i),ptHash(i+vec2(1.,0.)),s.x),
            mix(ptHash(i+vec2(0.,1.)),ptHash(i+vec2(1.,1.)),s.x),s.y);
}`;
const tint=`
 // Derivatives for all style arms are evaluated uniformly before conditionals.
 vec2 ptFoot=max(vec2(.0001),abs(dFdx(ptFacade.xy))+abs(dFdy(ptFacade.xy)));
 vec2 ptJointFoot=max(vec2(.0001),abs(dFdx(ptJoint.xy))+abs(dFdy(ptJoint.xy)));
 float ptYFoot=max(.0001,abs(dFdx(ptPosition.y))+abs(dFdy(ptPosition.y)));
 float ptOwner=floor((ptFacade.w+.10)/8.),ptRole=ptFacade.w-8.*ptOwner;
 vec3 ptSkin=vec3(.46),ptTrim=vec3(.65),ptBase=vec3(.25),ptRecess=vec3(.29),
  ptPane=vec3(.06,.10,.11),ptSky=vec3(.17,.24,.25);
 vec2 ptBands=vec2(0.);
 float ptPitch=.25,ptPhase=.06,ptGlazed=0.;
 ${palette}
 if(ptRole<.5){
  // Wide irregular wash is anchored in the stock XZ, continuous at corners.
  // Close texture is mathematical illustration, not measured paint or joints.
  float ptCloud=ptNoise(ptPosition.xz*.16+vec2(ptPosition.y*.27,6.3*ptOwner));
  float ptWeather=ptNoise(ptPosition.xz*.47+vec2(ptPosition.y*.64,3.1));
  float ptFascia=ptBand(ptFacade.z,ptYFoot,0.,.244);
  float ptDrip=ptBand(ptFacade.z,ptYFoot,.214,.337);
  float ptUpperShade=1.-smoothstep(.12,.70,ptFacade.z);
  float ptStone=1.-smoothstep(.41,.67,ptFacade.y);
  float ptFoundationBand=ptBand(ptFacade.y,ptFoot.y,.47,.605);
  float ptLowerShade=1.-smoothstep(.32,1.86,ptFacade.y);
  float ptFrame=max(ptBand(ptFacade.x,ptFoot.x,0.,.159),ptBand(ptJoint.x-ptFacade.x,ptFoot.x,0.,.159));
  float ptBandA=ptBands.x>0.?ptBand(ptPosition.y-ptBands.x,ptYFoot,-.09,.106):0.;
  float ptBandB=ptBands.y>0.?ptBand(ptPosition.y-ptBands.y,ptYFoot,-.073,.088):0.;
  float ptBayScale=1.-smoothstep(.28,.80,max(ptFoot.x,ptYFoot));
  float ptJointScale=1.-smoothstep(.25,.71,ptYFoot);
  float ptGrain=ptCourse((ptPosition.y+ptPhase)/ptPitch,ptYFoot/ptPitch,.028,.152)*ptJointScale;
  if(ptOwner>1.5&&ptOwner<2.5){
   // Vertical broad-board language is visibly distinct from surface lap.
   ptGrain=ptCourse((ptFacade.x+ptPhase+.13*ptJoint.y)/ptPitch,ptFoot.x/ptPitch,.039,.17)*
    (1.-smoothstep(.22,.74,ptFoot.x));
  }else if(ptOwner>2.5){
   // Mortar tone on matte renderable masonry, no simulated extruded brick.
   float ptRowBlend=ptCourse((ptPosition.y+ptPhase)/(2.*ptPitch),ptYFoot/(2.*ptPitch),.0,.50);
   float ptMortar=mix(ptCourse((ptFacade.x+.33)/.66,ptFoot.x/.66,.01,.095),
     ptCourse(ptFacade.x/.66,ptFoot.x/.66,.01,.095),ptRowBlend)*
     (1.-smoothstep(.17,.55,max(ptFoot.x,ptYFoot)));
   ptGrain=.74*ptGrain+.61*ptMortar;
  }
  vec3 ptCloth=ptSkin*(1.+.126*(ptCloud-.5)+.094*(ptWeather-.5)-.094*ptGrain+.028*ptBayScale*(ptWeather-.5));
  ptCloth*=1.-ptUpperShade*.143-ptLowerShade*(.084+.046*ptWeather);
  ptCloth=mix(ptCloth,ptBase*(.93+.148*ptCloud),.815*ptStone);
  ptCloth=mix(ptCloth,mix(ptSkin,ptTrim,.72),max(ptFascia*.95,max(ptFrame*.67,max(ptBandA*.71,ptBandB*.56))));
  diffuseColor.rgb=ptCloth*(1.-.064*ptDrip)+ptFoundationBand*ptTrim*.037;
 }else if(ptRole<2.5){
  // The normal here comes from the real chamfer/jamb triangle, not a decal.
  diffuseColor.rgb=mix(ptRecess,ptTrim,(ptRole<1.5?.55:.29));
 }else{
  float ptW=max(.25,ptJoint.z),ptH=max(.25,ptJoint.w),p=ptJoint.x,q=ptJoint.y;
  float ptFrame=max(max(ptBand(p,ptJointFoot.x,0.,.148),ptBand(ptW-p,ptJointFoot.x,0.,.148)),
    max(ptBand(q,ptJointFoot.y,0.,.171),ptBand(ptH-q,ptJointFoot.y,0.,.134)));
  float ptBar=ptRole>4.5?max(ptBand(p-.27*ptW,ptJointFoot.x,-.09,.09),ptBand(p-.74*ptW,ptJointFoot.x,-.09,.09)):
    ptRole>3.5?ptBand(p-.515*ptW,ptJointFoot.x,-.091,.091):0.;
  float ptRail=ptBand(q-(ptRole>3.5?.71:.50)*ptH,ptJointFoot.y,-.058,.058);
  float ptWood=max(ptFrame,max(ptBar,ptRail));
  float ptSkyWeight=.79*smoothstep(.085,1.,q/ptH)*(.86+.14*smoothstep(0.,1.,p/ptW));
  vec3 ptReflection=mix(ptPane,ptSky,ptSkyWeight);
  float ptSill=ptBand(q,ptJointFoot.y,0.,.18);
  diffuseColor.rgb=mix(ptReflection,ptTrim*(.83+.10*ptSill),ptWood);
  ptGlazed=1.-ptWood;
 }`;
const rough=`if(ptRole>2.5)roughnessFactor=mix(.83,.48,ptGlazed);`;
const once=(s:string,k:string)=>s.indexOf(k)>=0&&s.indexOf(k)===s.lastIndexOf(k);
/** One opaque material, old scene light, no maps, blending, offset or pass. */
export function portWallFinish(m:MeshStandardMaterial){
 const c='#include <common>',v='#include <begin_vertex>',f='#include <color_fragment>',r='#include <roughnessmap_fragment>';
 m.onBeforeCompile=s=>{
  if(!once(s.vertexShader,c)||!once(s.vertexShader,v)||!once(s.fragmentShader,c)||!once(s.fragmentShader,f)||!once(s.fragmentShader,r))
   throw Error('unknown r187 original material anchors');
  s.vertexShader=s.vertexShader.replace(c,c+'\n'+vDecl)
    .replace(v,v+'\nptFacade=ptFacadeChart;ptJoint=ptJoineryChart;ptPosition=position;');
  s.fragmentShader=s.fragmentShader.replace(c,c+'\n'+fDecl).replace(f,f+'\n'+tint).replace(r,r+'\n'+rough);
 };
 m.customProgramCacheKey=()=> 'kensington-port-four-ordinary-v1';
 return m;
}
export function analyticBand(p:number,footprint:number,a:number,b:number){
 const d=Math.max(.0001,footprint);return Math.max(0,Math.min(1,(Math.min(p+d*.5,b)-Math.max(p-d*.5,a))/d));
}
