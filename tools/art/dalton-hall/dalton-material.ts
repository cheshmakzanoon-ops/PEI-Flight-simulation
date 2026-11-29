import * as THREE from 'three';

type Surface='brick'|'slate';
const periodic=/* glsl */`
float dtHash(vec2 p) {
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float dtMottle(vec2 p){
 vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(dtHash(k),dtHash(k+vec2(1.,0.)),f.x),mix(dtHash(k+vec2(0.,1.)),dtHash(k+1.),f.x),f.y);
}
vec2 dtEdge(vec2 x,vec2 width,vec2 feather) {
 return smoothstep(width-feather,width+feather,min(fract(x),1.-fract(x)));
}
`;
const brick=/* glsl */`
// Working authored sizes in metres, based on common masonry proportions.
// No photographic sampled surface, exact material product or dimensional claim.
vec2 dtGrid=dtUV/vec2(.224,.084);
dtGrid.x+=mod(floor(dtGrid.y),2.)*.5;
vec2 dtAA=max(vec2(.003),fwidth(dtUV)/vec2(.224,.084));
vec2 dtCore=dtEdge(dtGrid,vec2(.031,.071),dtAA*.57);
float dtFar=1.-smoothstep(.27,.77,max(dtAA.x,dtAA.y));
float dtHistory=mix(.88,1.07,dtHash(floor(dtGrid)))*mix(.90,1.10,dtMottle(dtUV*.85));
vec3 dtBody=diffuseColor.rgb*dtHistory;
vec3 dtJoint=diffuseColor.rgb*vec3(1.28,1.36,1.29);
float dtExposed=dtCore.x*dtCore.y;
diffuseColor.rgb=mix(diffuseColor.rgb*mix(.93,1.067,dtMottle(dtUV*.35)),mix(dtJoint,dtBody,dtExposed),dtFar);
`;
const slate=/* glsl */`
vec2 dtGrid=dtUV/vec2(.395,.236);
dtGrid.x+=mod(floor(dtGrid.y),2.)*.5;
vec2 dtAA=max(vec2(.003),fwidth(dtUV)/vec2(.395,.236));
vec2 dtCore=dtEdge(dtGrid,vec2(.036,.082),dtAA*.62);
float dtFar=1.-smoothstep(.26,.68,max(dtAA.x,dtAA.y));
float dtSlateTone=mix(.87,1.16,dtHash(floor(dtGrid)));
vec3 dtFace=diffuseColor.rgb*dtSlateTone;
diffuseColor.rgb=mix(diffuseColor.rgb*mix(.98,1.035,dtHash(floor(dtUV*.31))),mix(diffuseColor.rgb*.67,dtFace,dtCore.x*dtCore.y),dtFar);
`;
const change=(s:string,tag:string,insertion:string)=>{
 if(s.split(tag).length!==2)throw Error('Dalton finish: unknown Three.js material source');
 return s.replace(tag,tag+'\n'+insertion+'\n');
};
/** Original made-from-math finishes with screen-footprint fade. Group UVs are metric. */
export function makeDaltonMaterials(){
 const shader=(type:Surface)=>{
  const m=new THREE.MeshStandardMaterial(type==='brick'?
   {name:'Dalton warm brick',color:0xad6b60,roughness:.86,metalness:0}:
   {name:'Dalton slate courses',color:0x424850,roughness:.76,metalness:0});
  m.customProgramCacheKey=()=>`dalton-made-from-math-v1/${type}`;
  m.onBeforeCompile=q=>{
   q.vertexShader=change(change(q.vertexShader,'#include <common>','varying vec2 dtUV;'),'#include <begin_vertex>','dtUV=uv;');
   q.fragmentShader=change(change(q.fragmentShader,'#include <common>','varying vec2 dtUV;\n'+periodic),
    '#include <color_fragment>',type==='brick'?brick:slate);
  };
  return m;
 };
 return {
   brick:shader('brick'),slate:shader('slate'),
   stone:new THREE.MeshStandardMaterial({name:'Dalton beige masonry trim',color:0xb5a48e,roughness:.88,metalness:0}),
   frame:new THREE.MeshStandardMaterial({name:'Dalton dark window joinery',color:0x251f1c,roughness:.73,metalness:0}),
   glass:new THREE.MeshPhysicalMaterial({name:'Dalton unlit reflective glass',color:0x344648,roughness:.23,metalness:0,clearcoat:.33,clearcoatRoughness:.21})
 };
}
