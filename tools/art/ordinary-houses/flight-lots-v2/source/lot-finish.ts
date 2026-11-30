import type {MeshStandardMaterial} from 'three';
import {LOT_PALETTES} from './facade-art.ts';

const VDECL=`
attribute vec4 lotFacadeChart,lotJoineryChart;
varying vec4 lotFace,lotJoinery;
varying vec3 lotXYZ;`;
const FDECL=`
varying vec4 lotFace,lotJoinery;
varying vec3 lotXYZ;
float lotArtBand(float x,float fp,float a,float b){
 float d=max(0.0001,fp);
 return clamp((min(x+d*.5,b)-max(x-d*.5,a))/d,0.,1.);
}
float lotTotal(float x,float a,float b){return floor(x)*(b-a)+clamp(fract(x)-a,0.,b-a);}
float lotLapped(float x,float fp,float a,float b){
 float d=max(.0001,fp);
 return clamp((lotTotal(x+d*.5,a,b)-lotTotal(x-d*.5,a,b))/d,0.,1.);
}
float lotHash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float lotPatch(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(lotHash(i),lotHash(i+vec2(1,0)),f.x),mix(lotHash(i+vec2(0,1)),lotHash(i+vec2(1,1)),f.x),f.y);
}`;
const vec=(a:readonly number[])=>'vec3('+a.map(x=>x.toFixed(5)).join(',')+')';
const [a,b]=LOT_PALETTES;
const FCOLOUR=`
 // All derivatives are defined uniformly, before any surface branch.
 vec2 lotP=max(vec2(0.0001),abs(dFdx(lotFace.xy))+abs(dFdy(lotFace.xy)));
 vec2 lotJ=max(vec2(0.0001),abs(dFdx(lotJoinery.xy))+abs(dFdy(lotJoinery.xy)));
 float lotYFoot=max(0.0001,abs(dFdx(lotXYZ.y))+abs(dFdy(lotXYZ.y)));
 float lotLot=step(7.5,lotFace.w),lotRole=lotFace.w-8.*lotLot;
 vec3 lotTrim=mix(${vec(a.trim)},${vec(b.trim)},lotLot);
 vec3 lotBase=mix(${vec(a.base)},${vec(b.base)},lotLot);
 vec3 lotWash=mix(${vec(a.wash)},${vec(b.wash)},lotLot);
 float lotBaseY=mix(${a.baseY},${b.baseY},lotLot);
 float lotGrainPitch=mix(${a.pitch},${b.pitch},lotLot);
 float lotLayer=mix(${a.phase},${b.phase},lotLot);
 float lotGlazed=0.;
 if(lotRole<.5){
  // Large, smooth irregular variation in local stock metres, continuous in
  // XZ through the common right-angle corner. Board pitch/paint join there.
  float lotTex=lotPatch(lotXYZ.xz*.161+vec2(3.7*lotLot,lotXYZ.y*.144));
  float lotFine=lotPatch(lotXYZ.xz*.437+vec2(lotXYZ.y*.701,7.14));
  float lotWear=(.64*lotTex+.36*lotFine-.5);
  float lotGrain=lotLapped((lotXYZ.y+lotLayer)/lotGrainPitch,lotYFoot/lotGrainPitch,.035,.183);
  float lotGrainFade=1.-smoothstep(.19,.55,lotYFoot);
  float lotLow=1.-smoothstep(.42,1.49,lotFace.y);
  diffuseColor.rgb*=mix(vec3(1.),lotWash,lotLow*.42)*
    (1.+lotWear*.142-.107*lotGrainFade*lotGrain-.064*lotLow*lotTex);
  // Paint/finish follows the existing closed wall plane; never a protruding
  // lip or roof change. Matte board, stone-tone base, and wrapping fascia.
  float lotToBase=lotXYZ.y-lotBaseY;
  float lotFoundation=1.-smoothstep(-lotYFoot*.5,lotYFoot*.5,lotToBase);
  diffuseColor.rgb=mix(diffuseColor.rgb,lotBase*(.92+.15*lotTex),lotFoundation*.92);
  float lotWaterTable=lotArtBand(lotToBase,lotYFoot,-.068,.134);
  float lotWest=lotArtBand(lotFace.x,lotP.x,0.,.224),lotEast=lotArtBand(lotJoinery.z-lotFace.x,lotP.x,0.,.224);
  float lotFascia=lotArtBand(lotFace.z,lotYFoot,0.,.322);
  float lotDrip=lotArtBand(lotFace.z,lotYFoot,.316,.398);
  float lotTrimMask=max(max(lotWest,lotEast)*.88,max(lotFascia*.91,lotWaterTable*.79));
  diffuseColor.rgb=mix(diffuseColor.rgb,lotTrim*(.958+.048*lotTex),lotTrimMask)*(1.-.086*lotDrip);
 }else if(lotRole<1.5){
  diffuseColor.rgb=mix(diffuseColor.rgb,lotTrim,.265);
 }else{
  float u=lotJoinery.x,v=lotJoinery.y,w=lotJoinery.z,h=lotJoinery.w;
  float lotEdge=max(max(lotArtBand(u,lotJ.x,0.,.148),lotArtBand(w-u,lotJ.x,0.,.148)),
   max(lotArtBand(h-v,lotJ.y,0.,.130),max(lotArtBand(v,lotJ.y,0.,.138),.55*lotArtBand(v,lotJ.y,.138,.211))));
  float lotBars=lotArtBand(v-.49*h,lotJ.y,-.063,.063);
  if(lotRole>2.5)lotBars=max(lotArtBand(u-.535*w,lotJ.x,-.075,.075),lotArtBand(v-.72*h,lotJ.y,-.048,.048));
  if(lotRole>3.5)lotBars=max(max(lotArtBand(u-.245*w,lotJ.x,-.073,.073),lotArtBand(u-.755*w,lotJ.x,-.073,.073)),
   lotArtBand(v-.739*h,lotJ.y,-.051,.051));
  float lotFrame=max(lotEdge,lotBars);
  vec3 lotGlassHigh=mix(${vec(a.paneHigh)},${vec(b.paneHigh)},lotLot);
  float lotSky=smoothstep(.07,.96,v/h)*(.74+.18*smoothstep(.05,.86,u/w));
  // Modest static body colour gradient; original PBR handles the lighting.
  // No photography, emissive impostors, custom reflectance probe or alpha.
  vec3 lotPane=mix(diffuseColor.rgb,lotGlassHigh,lotSky);
  float lotSill=lotArtBand(v,lotJ.y,0.,.138);
  diffuseColor.rgb=mix(lotPane,lotTrim*(.82+.11*lotSill),lotFrame);
  lotGlazed=1.-lotFrame;
 }`;
const ROSS=`
 if(lotRole>1.5)roughnessFactor=mix(.83,.49,lotGlazed); `;
/** Authored mat with the same scene light and ordinary opacity as V1.
 * The wall assembly remains one material, no fetched art or extra draw. */
export function ordinaryWindowWallFinish(material:MeshStandardMaterial){
 const common='#include <common>',vStage='#include <begin_vertex>',fColor='#include <color_fragment>',fRough='#include <roughnessmap_fragment>';
 const one=(s:string,p:string)=>s.split(p).length===2;
 material.onBeforeCompile=shader=>{
  if(!one(shader.vertexShader,common)||!one(shader.vertexShader,vStage)||
    !one(shader.fragmentShader,common)||!one(shader.fragmentShader,fColor)||!one(shader.fragmentShader,fRough))
   throw Error('changed original lot ShaderLib anchors');
  shader.vertexShader=shader.vertexShader.replace(common,common+'\n'+VDECL)
   .replace(vStage,vStage+'\nlotFace=lotFacadeChart;lotJoinery=lotJoineryChart;lotXYZ=position;');
  shader.fragmentShader=shader.fragmentShader.replace(common,common+'\n'+FDECL)
   .replace(fColor,fColor+'\n'+FCOLOUR).replace(fRough,fRough+'\n'+ROSS);
 };
 material.customProgramCacheKey=()=> 'pei-original-ordinary-lot-recess-joinery-v3';
}
