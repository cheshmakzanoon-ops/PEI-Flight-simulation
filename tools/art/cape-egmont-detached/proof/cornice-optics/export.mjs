/** No drawable context. Capture pinned Three r187 Material GLSL and actual original arrays. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {getDFGLUT} from 'three/src/renderers/shaders/DFGLUTData.js';
const R=resolve(process.argv[2]),out=resolve(process.argv[3]);
const art=resolve(R,'tools/art/cape-egmont-detached');
const oldPin='14853a50fc39c8fd7cdc6211ba14bf01290ad09a849ca459217738122f4faa84',
 coatPin='afc97e8e743041775e701f5fa4315dd9ddc3f25a8816c54d6d467c6e283c3d47';
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(T.REVISION,'187');
assert.equal(sha(readFileSync(resolve(art,'tower.ts'))),oldPin);
assert.equal(sha(readFileSync(resolve(art,'molded-cornice.ts'))),coatPin);
const {egmontTower}=await import(pathToFileURL(resolve(art,'tower.ts')));
const {egmontMoldedStudy}=await import(pathToFileURL(resolve(art,'molded-cornice.ts')));
const old=egmontTower(),coat=egmontMoldedStudy();
mkdirSync(out);
const buf=a=>typeof a==='string'?Buffer.from(a):Buffer.from(a.buffer,a.byteOffset,a.byteLength);
function put(a){
 const b=buf(a),h=sha(b),f=h+'.blob';
 if(!existsSync(resolve(out,f)))writeFileSync(resolve(out,f),b,{flag:'wx'});
 else assert.deepEqual(readFileSync(resolve(out,f)),b);
 return {blob:f,sha:h,bytes:b.byteLength};
}
const tex=q=>{
 if(!q)return null;
 assert(q.isDataTexture&&q.image.data instanceof Uint8Array&&q.format===T.RGBAFormat&&q.type===T.UnsignedByteType);
 assert(q.magFilter===T.LinearFilter&&q.minFilter===T.LinearMipmapLinearFilter&&q.wrapS===T.RepeatWrapping&&q.wrapT===T.RepeatWrapping&&!q.flipY);
 q.updateMatrix();
 return {...put(q.image.data),extent:[q.image.width,q.image.height],space:q.colorSpace,anisotropy:q.anisotropy,
  mip:q.generateMipmaps,matrix:q.matrix.toArray()};
};
function capture(m,marker){
 const v=T.ShaderLib.standard.vertexShader,raw=T.ShaderLib.standard.fragmentShader,key='#include <dithering_fragment>';
 assert(raw.split(key).length===2&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile);
 const frag=marker?'uniform highp float roleCode;\n'+raw.replace(key,key+'\n gl_FragColor=vec4(vec3(roleCode),1.);'):raw;
 const gl={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createProgram:()=>({}),createShader:k=>({k}),
  shaderSource(s,src){s.src=src;},compileShader(){},attachShader(){},linkProgram(){},deleteShader(){},bindAttribLocation(){}};
 const param={vertexShader:v,fragmentShader:frag,defines:m.defines,vertexColors:m.vertexColors,opaque:true,
  shaderType:m.type,shaderName:m.name,precision:'highp',map:!!m.map,mapUv:'uv',bumpMap:!!m.bumpMap,bumpMapUv:'uv',
  fog:false,envMap:false,numSunLights:0,numDirLights:1,numHemiLights:1,numPointLights:0,numSpotLights:0,numRectAreaLights:0,
  numLightProbes:0,numLightProbeGrids:0,numSpotLightMaps:0,numDirLightShadows:0,numSunLightShadows:0,numSpotLightShadows:0,
  numSpotLightShadowsWithMaps:0,numPointLightShadows:0,numClippingPlanes:0,numClipIntersection:0,
  toneMapping:T.ACESFilmicToneMapping,outputColorSpace:T.SRGBColorSpace,logarithmicDepthBuffer:false,
  rendererExtensionParallelShaderCompile:false};
 const sh=new WebGLProgram({getContext:()=>gl},m.customProgramCacheKey(),param,{});
 return {vs:put(sh.vertexShader.src),fs:put(sh.fragmentShader.src)};
}
function geometry(g){
 assert(!g.index&&!g.indirect&&!g.groups.length);
 return {n:g.attributes.position.count,attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>{
  assert(a.array instanceof Float32Array&&!a.normalized&&a.count===g.attributes.position.count);
  return [k,{...put(a.array),size:a.itemSize}];
 }))};
}
function part(o,role){
 const m=o.material;
 assert(m instanceof T.MeshStandardMaterial&&!m.isMeshPhysicalMaterial&&!m.transparent&&m.depthWrite&&m.depthTest&&m.side===T.FrontSide);
 assert(m.opacity===1&&(!o.parent||o.parent===old||o.parent===coat));
 return {role,...geometry(o.geometry),program:capture(m,false),palette:capture(m,true),
  diffuse:m.color.toArray(),emissive:m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray(),
  roughness:m.roughness,metalness:m.metalness,bumpScale:m.bumpScale,
  map:tex(m.map),bumpMap:tex(m.bumpMap)};
}
const group=(root,newOne)=>root.children.flatMap((o,i)=>{
 if(o.material.isMeshPhysicalMaterial&&o.material.transmission>0)return [];
 return [part(o,newOne&&i===root.children.length-1?'cove':o.material.vertexColors?'white':'other-'+i)];
});
assert.equal(old.children.length,15);assert.equal(coat.children.length,16);
const oldParts=group(old,false),coatParts=group(coat,true);
assert.equal(oldParts.length,7);assert.equal(coatParts.length,8);
const oldGlass=old.children.filter(o=>o.material.isMeshPhysicalMaterial&&o.material.transmission>0);
const coatGlass=coat.children.filter(o=>o.material.isMeshPhysicalMaterial&&o.material.transmission>0);
assert.equal(oldGlass.length,8);assert.deepEqual(oldGlass.map(m=>geometry(m.geometry)),coatGlass.map(m=>geometry(m.geometry)));
const pad=new T.Mesh(new T.PlaneGeometry(110,110).toNonIndexed().rotateX(-Math.PI/2).translate(0,-.023,0),
 new T.MeshStandardMaterial({color:0x8f9982,roughness:1}));
const constant=part(pad,'neutral-pad');
const fixture={
 exterior:{eye:[29,8.65,18],aim:[0,6.73,0]},
 deck:{eye:[13,11.1,9],aim:[0,10.9,0]},
 joinery:{eye:[10,10.35,8],aim:[0,9.65,0]},
};
const extent=[900,750],cam=new T.PerspectiveCamera(31,extent[0]/extent[1],.1,150);
const views=Object.fromEntries(Object.entries(fixture).map(([k,v])=>{
 cam.position.set(...v.eye);cam.lookAt(...v.aim);cam.updateMatrixWorld(true);
 const V=cam.matrixWorldInverse,N=new T.Matrix3().getNormalMatrix(V);
 return [k,{...v,projection:cam.projectionMatrix.toArray(),view:V.toArray(),normal:N.toArray(),
  sun:{direction:new T.Vector3(14,20,8).normalize().transformDirection(V).toArray(),
   color:new T.Color(0xfff0d6).multiplyScalar(2.8).toArray()},
  hemisphere:{direction:new T.Vector3(0,1,0).transformDirection(V).toArray(),
   skyColor:new T.Color(0xb3dcff).multiplyScalar(1.38).toArray(),
   groundColor:new T.Color(0xad9380).multiplyScalar(1.38).toArray()}}];
}));
const lut=getDFGLUT();assert(lut.image.data instanceof Uint16Array&&lut.image.width===16&&lut.image.height===16);
const d=put(lut.image.data);
assert.equal(d.sha,'b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79');
const manifest={scope:'Opaque-role static Mesa only. Actual locked factory geometry, textures and r187 Standard GLSL (no PMREM, shadows or glass transmission). Original camera scales, not a WebGL studio reproduction.',
 three:T.REVISION,art:{oldPin,coatPin},extent,views,old:oldParts,coat:coatParts,constant,
 omittedGlassProjectedForCrop:oldGlass.map(o=>geometry(o.geometry)),dfg:d,retiredOldWhite:[87,159]};
writeFileSync(resolve(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
console.log(sha(readFileSync(resolve(out,'manifest.json'))));
