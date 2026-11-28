import * as T from 'three';
import assert from 'node:assert/strict';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {makeWoodBankStudy} from './bank-material.ts';
assert.equal(T.REVISION,'187');
const sha=x=>createHash('sha256').update(x).digest('hex');
const lock=readFileSync(new URL('./CAMERA-REGISTER.json',import.meta.url));
const q=JSON.parse(lock),s=makeWoodBankStudy(new T.Vector3(...q.sun)),m=s.material;
const source={},fake={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createShader:type=>({type}),
 shaderSource:(s,a)=>source[s.type===35633?'vertex':'fragment']=a,compileShader:()=>{},createProgram:()=>({}),
 attachShader:()=>{},bindAttribLocation:()=>{},linkProgram:()=>{}};
new WebGLProgram({getContext:()=>fake},'detached-original-wood-bank',{
 shaderType:'ShaderMaterial',shaderName:'',precision:'highp',vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,
 defines:{},outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,opaque:true,
 logarithmicDepthBuffer:false,vertexColors:false,numDirLights:0,numPointLights:0,numSpotLights:0,numSpotLightMaps:0,
 numRectAreaLights:0,numHemiLights:0,numLightProbeGrids:0,numDirLightShadows:0,numSpotLightShadows:0,
 numSpotLightShadowsWithMaps:0,numClippingPlanes:0,numClipIntersection:0
},{});
const pack=x=>{
 const b=Buffer.from(x.array.buffer,x.array.byteOffset,x.array.byteLength);
 return {itemSize:x.itemSize,normalized:x.normalized,kind:x.array.constructor.name,bytes:b.length,sha:sha(b),b64:b.toString('base64')};
};
const g=s.geometry, data={vertices:g.attributes.position.count,indices:g.index.count,
 attrs:{position:pack(g.attributes.position),normal:pack(g.attributes.normal),bankRole:pack(g.attributes.bankRole),
  bankLocal:pack(g.attributes.bankLocal),triIndex:pack(g.index)}};
assert(data.indices/3<=q.gate.maxGeometryTriCount);
const [W,H]=q.frame;
const view=q.views.map(p=>{
 const c=new T.PerspectiveCamera(p.fov,W/H,...q.cameraNearFarM);
 c.position.fromArray(p.eye);c.lookAt(...p.look);c.updateMatrixWorld(true);
 const projection=c.projectionMatrix.toArray();
 c.setViewOffset(W,H,.25,.25,W,H);
 return {...p,matrix:[c.matrixWorldInverse.toArray(),projection],phaseProjection:c.projectionMatrix.toArray(),
  rangeM:c.position.distanceTo(new T.Vector3(...p.look))};
});
console.log(JSON.stringify({scope:q.scope,three:T.REVISION,frame:q.frame,lights:m.uniforms.bankSun.value.toArray(),
 gate:q.gate,packed:data,source,sourceSHA:Object.fromEntries(Object.entries(source).map(([k,v])=>[k,sha(v)])),planSHA:sha(lock),views:view}));
s.dispose();
