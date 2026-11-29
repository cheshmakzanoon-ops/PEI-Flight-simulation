import * as T from 'three';
import {leafVertex,leafFragment} from './stock-crown-program.ts';
export const AIR_BOX=[50112,34368,50688,34944] as const;
const vertexDecl='flat varying float forestBeltEdge;flat varying int forestOriginal;varying vec3 forestAt;uniform int forestStop;\n';
const fragDecl='flat varying float forestBeltEdge;flat varying int forestOriginal;varying vec3 forestAt;uniform float forestGain;uniform int forestPalette,forestSign;\n';
const V='gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);',OUT='#include <tonemapping_fragment>',END='#include <colorspace_fragment>';
export function canopyAirSource(v:string,f:string){
 if(v!==leafVertex||f!==leafFragment||v.split(V).length!==2||f.split(OUT).length!==2||f.split(END).length!==2)return;
 return {vertexShader:vertexDecl+v.replace(V,`forestAt=p;forestOriginal=gl_InstanceID<forestStop?1:0;
 vec2 beltInside=min(stem.xz-vec2(50112.,34368.),vec2(50688.,34944.)-stem.xz);
 forestBeltEdge=forestOriginal==1?smoothstep(0.,72.,min(beltInside.x,beltInside.y)):0.;
 `+V),fragmentShader:fragDecl+f.replace(OUT,`float forestD=length(forestAt-cameraPosition);
 vec2 crownBound=min(forestAt.xz-vec2(50112.,34368.),vec2(50688.,34944.)-forestAt.xz);
 float strictEdge=min(forestBeltEdge,smoothstep(0.,72.,min(crownBound.x,crownBound.y)));
 float forestMix=strictEdge*smoothstep(280.,460.,forestD)*(1.-smoothstep(1750.,2048.,forestD));
 if(forestGain>0.&&forestMix>0.){
   float ext=(1.-exp(-forestD*(.000013+.000008*exp(-max(forestAt.y,0.)/1100.))));
   vec3 aerial=mix(gl_FragColor.rgb,vec3(.56,.68,.72),clamp(ext,0.,.91));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,aerial,forestMix);
 }
 `+OUT).replace(END,END+`
 bool signedHere=(forestPalette==1&&forestMix>0.)||(forestPalette==2&&forestOriginal==1&&forestD<=280.)||
 (forestPalette==3&&forestOriginal==1&&forestBeltEdge==0.&&forestD>=650.);
 if(signedHere)gl_FragColor.rgb=forestSign==1?vec3(1.,0.,1.):vec3(0.,1.,0.);`)};
}
export function borrowCanopyAir(m:T.ShaderMaterial){
 const src=canopyAirSource(m.vertexShader,m.fragmentShader);if(!src||!m.alphaToCoverage||m.transparent||!m.depthWrite||!m.depthTest||
  m.side!==T.DoubleSide||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey||
  m.uniforms.canopy?.value?.isTexture!==true||m.uniforms.canopy.value.colorSpace!==T.SRGBColorSpace||m.uniforms.canopy.value.anisotropy!==2||!m.uniforms.canopySun?.value?.isVector3)return;
 const clone=new T.ShaderMaterial().copy(Object.create(m,{uniforms:{value:{}}}) as T.ShaderMaterial);
 Object.assign(clone,src);clone.uniforms={...m.uniforms,forestStop:{value:0},forestGain:{value:0},forestPalette:{value:0},forestSign:{value:0}};
 if(clone.uniforms.canopy!==m.uniforms.canopy||clone.uniforms.canopySun!==m.uniforms.canopySun)throw Error('lost source uniforms');return clone;
}
