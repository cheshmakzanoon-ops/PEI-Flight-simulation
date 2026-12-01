/** Roof-only optical addition for the same original retained indices. Prepare
 * type- and scope-checked donor outside the standard draw. Does not mount. */
import {ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, ShaderMaterial, SRGBColorSpace, UnsignedByteType} from 'three';
import {forkLiveShaderUniforms} from '../live-shader-uniforms.ts';
const exact='238e8a43ca938b30730970f99529892412fa85ea1107ed58d25a88f4a5faa1e7',capWords=512*512*4;
const getHash=async (a:Uint8Array<ArrayBuffer>)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),u=>u.toString(16).padStart(2,'0')).join('');
const one=(s:string,a:string,b:string)=>s.split(a).length===2?s.replace(a,b):undefined;
export function roofScope75(nativeVertexID:number,capRole:number,style:number){
 return Number.isInteger(nativeVertexID)&&nativeVertexID>=4761&&nativeVertexID<4800&&capRole===1&&style===0;
}
/** Baseline and ordered façade program use identical original local XZ on
 * 4761..4799. Authored wall vertices are appended above the original bank. */
export async function detachedRoofCompose(donor:ShaderMaterial,raw:Uint8Array<ArrayBuffer>){
 if(!(donor instanceof ShaderMaterial)||donor.transparent||!donor.depthTest||!donor.depthWrite||!donor.vertexColors||
     !donor.uniforms.srsWestLive||!globalThis.crypto?.subtle||raw.byteLength!==capWords)return;
 const color=raw.slice();
 if(await getHash(color)!==exact)return;
 const vertex=donor.vertexShader,fragment=donor.fragmentShader;
 if(vertex.includes('capSource75')||fragment.includes('capSource75')||fragment.includes('capMap75'))return;
 const v=one(vertex,' attribute float topFlag, facadeStyle;',
  ' attribute float topFlag, facadeStyle;\n flat varying float capSource75;');
 const V=v&&one(v,'void main(){','void main(){capSource75=(gl_VertexID>=4761&&gl_VertexID<4800&&topFlag==1.0&&facadeStyle==0.0)?1.0:0.0;');
 const f=one(fragment,' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;',
  ' varying vec2 uv2d;varying vec3 tint,wp,normalW;varying float roof,facade;\n flat varying float capSource75;uniform sampler2D capMap75;uniform float capGain75;');
 const marker=' if(srsWestLive==1.){';
 const rgb=[
  '',
  ' if(capGain75==1.0){',
  '  vec2 t=(uv2d-vec2(916.7813224171114,780.2883242667995))/vec2(77.,69.);',
  '  vec2 dx=dFdx(t),dy=dFdy(t);',
  '  if(capSource75>.5&&all(greaterThanEqual(t,vec2(0.)))&&all(lessThanEqual(t,vec2(1.))))c=textureGrad(capMap75,t,dx,dy).rgb;',
  ' }',
  ''
 ].join('\n');
 const F=f&&one(f,marker,rgb+marker);
 if(!V||!F)return;
 const gain={value:0},map=new DataTexture(color,512,512,RGBAFormat,UnsignedByteType);
 map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=ClampToEdgeWrapping;map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter;
 map.unpackAlignment=1;map.premultiplyAlpha=false;map.generateMipmaps=true;map.flipY=false;map.needsUpdate=true;
 const material=forkLiveShaderUniforms(donor,{capMap75:{value:map},capGain75:gain});
 material.vertexShader=V;material.fragmentShader=F;
 let disposed=false;
 return Object.freeze({map,material,gain,dispose(){if(!disposed){disposed=true;gain.value=0;material.dispose();map.dispose();}}});
}
