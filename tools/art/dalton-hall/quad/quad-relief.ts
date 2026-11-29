import type {MeshStandardMaterial} from 'three';

const normal=/* glsl */`
vec3 quadFinishNormal(vec3 n,vec2 dd) {
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
 vec3 rx=cross(dy,n),ry=cross(n,dx);
 float f=dot(dx,rx);
 return abs(f)<1.e-13?n:normalize(abs(f)*n-sign(f)*(dd.x*rx+dd.y*ry));
}
`;
/** Optional studio relief in metres. Leaves the original published study unchanged. */
export function useQuadRelief(m:{brick:MeshStandardMaterial;slate:MeshStandardMaterial}){
 for(const kind of ['brick','slate'] as const){
  const mat=m[kind],base=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey=()=>key()+'/quad-surface-depth-v1';
  mat.onBeforeCompile=(source,renderer)=>{
   base(source,renderer);
   const p='#include <normal_fragment_maps>',common='#include <common>';
   if(source.fragmentShader.split(p).length!==2||source.fragmentShader.split(common).length!==2||
     !source.fragmentShader.includes('dtFar')||!source.fragmentShader.includes('dtCore'))throw Error('unknown Quad study material shader');
   const height=kind==='brick'?'dtCore.x*dtCore.y*.0041+.0013*dtMottle(dtUV*28.)':
    'dtCore.x*dtCore.y*.0035+.0007*dtMottle(dtUV*19.)';
   source.fragmentShader=source.fragmentShader.replace(common,common+'\n'+normal).replace(p,`${p}
    float dtMortarDepth=(${height})*dtFar;
    vec2 dtMatGrad=clamp(vec2(dFdx(dtMortarDepth),dFdy(dtMortarDepth)),vec2(-.0028),vec2(.0028));
    normal=quadFinishNormal(normal,dtMatGrad*faceDirection);
    roughnessFactor=clamp(roughnessFactor+(1.-dtCore.x*dtCore.y)*.045*dtFar,.12,1.);
   `);
  };
 }
}
