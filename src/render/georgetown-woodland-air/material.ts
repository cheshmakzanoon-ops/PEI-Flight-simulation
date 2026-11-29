import * as T from 'three';
import {leafVertex,leafFragment} from '../stock-crown-program.ts';
import {opaqueCoverageBlend} from '../opaque-coverage-alpha.ts';
const U='gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);',F='#include <tonemapping_fragment>';
export const BELT_LIMITS=[50112,34368,50688,34944] as const;
export const FOREST_SOURCE={atlas:'bd199a74d29527714e0b214cb66cc95a544992380abc9df1645300ba2680403a',
 vertex:'7cdc5727c9ddd750358ff213f6f2f6c9e07cfb3f927eb0ac2744d799795f0176',
 fragment:'0b87f025c69132184c76a824fe86163d202cce3b3f0f50d54c0350f1ad2fc2d8'} as const;
export function stockCrownMaterial(m:T.ShaderMaterial){
 return m.isShaderMaterial&&m.vertexShader===leafVertex&&m.fragmentShader===leafFragment&&m.visible&&m.side===T.DoubleSide&&
  m.alphaToCoverage&&!m.transparent&&m.depthWrite&&m.depthTest&&m.colorWrite&&m.depthFunc===T.LessEqualDepth&&
  !m.lights&&!m.wireframe&&m.vertexColors===false&&!m.polygonOffset&&m.opacity===1&&!m.alphaHash&&!m.alphaTest&&!m.stencilWrite&&
  !m.clipping&&!m.clippingPlanes?.length&&m.toneMapped&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
  m.customProgramCacheKey===T.Material.prototype.customProgramCacheKey&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&
  Object.keys(m.uniforms).length===2&&m.uniforms.canopy?.value?.isTexture===true&&m.uniforms.canopySun?.value?.isVector3===true&&
  Object.entries(opaqueCoverageBlend).every(([k,v])=>m[k as keyof typeof opaqueCoverageBlend]===v);
}
/** Borrow the original texture + sunlight. No texture clone, atlas repaint, substituted shadow or change to alpha/depth. */
export function makeForestAir(m:T.ShaderMaterial){
 if(!stockCrownMaterial(m)||leafVertex.split(U).length!==2||leafFragment.split(F).length!==2)return;
 const coat=new T.ShaderMaterial().copy(Object.create(m,{uniforms:{value:{}}}) as T.ShaderMaterial);
 coat.uniforms={...m.uniforms,peiForestStop:{value:0}};
 coat.vertexShader='flat varying float peiForestEdge;varying vec3 peiForestAt;uniform int peiForestStop;\n'+leafVertex.replace(U,`peiForestAt=p;
  vec2 belt=min(stem.xz-vec2(50112.,34368.),vec2(50688.,34944.)-stem.xz);
  peiForestEdge=gl_InstanceID<peiForestStop?smoothstep(0.,72.,min(belt.x,belt.y)):0.;\n`+U);
 coat.fragmentShader='flat varying float peiForestEdge;varying vec3 peiForestAt;\n'+leafFragment.replace(F,`if(peiForestEdge>0.){
  float d=length(peiForestAt-cameraPosition);
  vec2 belt=min(peiForestAt.xz-vec2(50112.,34368.),vec2(50688.,34944.)-peiForestAt.xz);
  float mixWeight=min(peiForestEdge,smoothstep(0.,72.,min(belt.x,belt.y)))*smoothstep(280.,460.,d)*(1.-smoothstep(1750.,2048.,d));
  if(mixWeight>0.){
   float ext=(1.-exp(-d*(.000013+.000008*exp(-max(peiForestAt.y,0.)/1100.))));
   vec3 air=mix(gl_FragColor.rgb,vec3(.56,.68,.72),clamp(ext,0.,.91));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,air,mixWeight);
  }
 }
 `+F);
 return coat;
}
