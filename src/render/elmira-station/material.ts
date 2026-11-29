import * as T from 'three';
// Downsampled from the project's original procedural shingle studio, not from photography.
const skins=[{url:new URL('./shingle-coat.webp',import.meta.url).href,bytes:37960,sha:'acf7d71cd3ee69043f1b6e846f278c91e8cc8600f08babb14db1759fc68f9651'},
 {url:new URL('./shingle-nr.webp',import.meta.url).href,bytes:25894,sha:'0b5178e197112834763df4644c35342cf127b9c2a4950cbeefbf0afe889dd2a2'}]as const;
export const elmiraSha=async(a:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
/** The two texture fetches happen only for the exact stock station tile. Normal Y is never colour- or alpha-corrected. */
export async function elmiraFinish(signal:AbortSignal){
 const bitmaps:ImageBitmap[]=[],textures:T.Texture[]=[];let mat:T.MeshStandardMaterial|undefined;
 const retire=()=>{mat?.dispose();for(const t of textures)t.dispose();for(const b of bitmaps)b.close();};
 try{for(const [i,s]of skins.entries()){
   const r=await fetch(s.url,{credentials:'same-origin',signal});if(!r.ok)throw Error('Missing original coat');const a=await r.arrayBuffer();if(a.byteLength!==s.bytes||await elmiraSha(a)!==s.sha)throw Error('Unregistered coat');
   const b=await createImageBitmap(new Blob([a],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:'none'});bitmaps.push(b);if(b.width!==256||b.height!==256)throw Error('Coat dimensions');
   const t=new T.Texture(b);textures.push(t);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
  }
  mat=elmiraRoofMaterial(textures[0],textures[1]);return{material:mat,retire};
 }catch{retire();return undefined;}
}
function inject(s:string,a:string,b:string){if(s.indexOf(a)<0||s.indexOf(a)!==s.lastIndexOf(a))throw Error('Unsupported roof shader');return s.replace(a,b);}
export function elmiraRoofMaterial(coat:T.Texture,packed:T.Texture){
 const material=new T.MeshStandardMaterial({name:'Elmira / measured hipped roof and track dormer',color:0xc6cbc8,map:coat,normalMap:packed,normalScale:new T.Vector2(.78,.78),roughness:.95,metalness:0});
 material.customProgramCacheKey=()=>'pei-elmira-passenger-upper-r187-v1';material.onBeforeCompile=s=>{
  s.vertexShader=inject(s.vertexShader,'#include <common>','#include <common>\nattribute float elmiraClosure;varying float vElmClosure;varying vec3 vElmWorld;');
  s.vertexShader=inject(s.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvElmClosure=elmiraClosure;vElmWorld=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=inject(s.fragmentShader,'#include <common>','#include <common>\nvarying float vElmClosure;varying vec3 vElmWorld;');
  s.fragmentShader=inject(s.fragmentShader,'#include <map_fragment>','#include <map_fragment>\nif(vElmClosure>.5){float boards=1.-smoothstep(.008,.035,abs(fract(vMapUv.y/.16+.5)-.5));float resol=1.-smoothstep(.02,.12,fwidth(vMapUv.y));diffuseColor.rgb=vec3(.225,.204,.17)*(1.-.14*boards*resol);}');
  s.fragmentShader=inject(s.fragmentShader,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(vElmClosure<.5)roughnessFactor*=texture2D(normalMap,vNormalMapUv).a;');
  s.fragmentShader=inject(s.fragmentShader,'#include <normal_fragment_maps>','vec3 elmGeometricNormal=normal;\n#include <normal_fragment_maps>\nif(vElmClosure>.5)normal=elmGeometricNormal;');
  s.fragmentShader=inject(s.fragmentShader,'#include <tonemapping_fragment>','float elmMist=1.-exp(-distance(vElmWorld,cameraPosition)*.000022);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.56,.68,.72),elmMist);\n#include <tonemapping_fragment>');
 };
 try{material.onBeforeCompile({vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}as Parameters<typeof material.onBeforeCompile>[0],undefined!);}catch(e){material.dispose();throw e;}
 return material;
}
