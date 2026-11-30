import {ShaderLib} from 'three';
import {createMairMaterial,type Role} from '../mair.ts';

/** Original interpretive finishes. No inferred observed material or source pixels. */
type FinishingRole='roof'|'glazedPanes';
type Pair=Readonly<{vertexShader:string;fragmentShader:string}>;
function insertAt(source:string,tag:string,code:string,after=false){
 const i=source.indexOf(tag);
 if(i<0||i!==source.lastIndexOf(tag))return;
 return after?source.slice(0,i)+tag+code+source.slice(i+tag.length):source.slice(0,i)+code+source.slice(i);
}
export function compileMairFinish(role:FinishingRole,v:string,f:string):Pair|undefined{
 if(v.includes('mairFinishUV')||f.includes('mairFinishGlass')||f.includes('mairFinishRoof'))return;
 if(role==='glazedPanes'){
  const mod=insertAt(f,'#include <opaque_fragment>',`
   // Fresnel of illustrative warm/cool sky. No fake interior or photograph.
   vec3 mairFinishGlassI=-normalize(vViewPosition);
   vec3 mairFinishGlassN=normalize(normal);
   vec3 mairFinishGlassR=transformDirectionByInverseViewMatrix(reflect(mairFinishGlassI,mairFinishGlassN),viewMatrix);
   float mairFinishGlassF=.027+.29*pow(1.-clamp(dot(-mairFinishGlassI,mairFinishGlassN),0.,1.),4.1);
   float mairFinishGlassY=clamp(mairFinishGlassR.y*.87+.35,0.,1.);
   vec3 mairFinishGlassSky=mix(vec3(.055,.070,.064),vec3(.48,.62,.78),smoothstep(.12,.94,mairFinishGlassY));
   float mairFinishGlassBand=(mairFinishGlassR.y-.06)*4.;
   float mairFinishGlassHorizon=.055*exp(-mairFinishGlassBand*mairFinishGlassBand);
   mairFinishGlassSky+=mairFinishGlassHorizon*vec3(.99,.96,.84);
   outgoingLight=outgoingLight*.83+mairFinishGlassSky*mairFinishGlassF;
  `);
  return mod?{vertexShader:v,fragmentShader:mod}:undefined;
 }
 const commonV=insertAt(v,'#include <common>','\nvarying vec2 mairFinishUV;\n',true);
 const uv=commonV&&insertAt(commonV,'#include <begin_vertex>','\nmairFinishUV=uv;\n',true);
 const intro=insertAt(f,'#include <common>',`
  varying vec2 mairFinishUV;
  float mairFinishRoofHash(vec2 s){
   vec3 p=fract(vec3(s.xyx)*vec3(.10133,.11369,.13787));
   p+=dot(p,p.yzx+19.19);
   return fract((p.x+p.y)*p.z);
  }
  float mairFinishRoofNoise(vec2 s){
   vec2 i=floor(s),t=fract(s);t=t*t*(3.-2.*t);
   return mix(mix(mairFinishRoofHash(i),mairFinishRoofHash(i+vec2(1,0)),t.x),
    mix(mairFinishRoofHash(i+vec2(0,1)),mairFinishRoofHash(i+vec2(1,1)),t.x),t.y);
  }
  float mairFinishRoofInterval(float s,float law,float width){
   float a=s-law*.5,b=s+law*.5;
   float ea=floor(a)*width+min(width,fract(a));
   float eb=floor(b)*width+min(width,fract(b));
   return max(0.,eb-ea)/max(law,.002);
  }
 `,true);
 const detail=intro&&insertAt(intro,'#include <color_fragment>',`
  // UV components are modeled distances on the existing unmodified slopes.
  vec2 mairFinishRoofP=mairFinishUV;
  vec2 row=vec2(mairFinishRoofP.x/.177,mairFinishRoofP.y/.316);
  vec2 foot=max(fwidth(row),vec2(.002));
  float taper=1.-smoothstep(.32,1.1,max(foot.x,foot.y));
  float r=floor(row.x);
  row.y+=.5*mod(r,2.);
  float course=mairFinishRoofInterval(row.x,foot.x,.067);
  float joint=mairFinishRoofInterval(row.y,foot.y,.026);
  float chip=mairFinishRoofHash(vec2(r,floor(row.y)))-.5;
  float age=mairFinishRoofNoise(vec2(mairFinishRoofP.x*.83,mairFinishRoofP.y*.33))-.5;
  float base=mairFinishRoofNoise(mairFinishRoofP*.39)-.5;
  float ridge=.021*smoothstep(4.1,5.4,mairFinishRoofP.x);
  diffuseColor.rgb*=1.+age*.125+base*.102+ridge+taper*(chip*.105-course*.088-joint*.041);
 `,true);
 return uv&&detail?{vertexShader:uv,fragmentShader:detail}:undefined;
}
export function mairFinishedV2(role:Role){
 const m=createMairMaterial(role);
 if(role!=='roof'&&role!=='glazedPanes')return m;
 m.customProgramCacheKey=()=> 'mair-detached-wear-v2/'+role;
 m.onBeforeCompile=s=>{
  const f=compileMairFinish(role,s.vertexShader,s.fragmentShader);
  if(!f)throw Error('Detached Mair material source ABI changed');
  Object.assign(s,f);
 };
 return m;
}
export const compatibleMairV2=(role:FinishingRole)=>!!compileMairFinish(role,ShaderLib.standard.vertexShader,ShaderLib.standard.fragmentShader);
