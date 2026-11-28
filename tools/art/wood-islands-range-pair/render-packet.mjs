import * as T from 'three';
import assert from 'node:assert/strict';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {makeWoodIslandsRangePair,makeRangeStudioFloor} from './range-lights.ts';
assert.equal(T.REVISION,'187');
const sha=x=>createHash('sha256').update(x).digest('hex');
const lock=readFileSync(new URL('./CAMERA-REGISTER.json',import.meta.url));
const q=JSON.parse(lock),d=makeWoodIslandsRangePair({sun:new T.Vector3(...q.sun)}),m=d.material,land=makeRangeStudioFloor();
const source={},fake={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createShader:type=>({type}),
 shaderSource:(s,a)=>source[s.type===35633?'vertex':'fragment']=a,compileShader:()=>{},createProgram:()=>({}),
 attachShader:()=>{},bindAttribLocation:()=>{},linkProgram:()=>{}};
new WebGLProgram({getContext:()=>fake},'detached-wood-islands-range',{
 shaderType:'ShaderMaterial',shaderName:'',precision:'highp',vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,defines:{},
 outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,opaque:true,
 logarithmicDepthBuffer:false,vertexColors:false,numDirLights:0,numPointLights:0,numSpotLights:0,numSpotLightMaps:0,
 numRectAreaLights:0,numHemiLights:0,numLightProbeGrids:0,numDirLightShadows:0,numSpotLightShadows:0,
 numSpotLightShadowsWithMaps:0,numClippingPlanes:0,numClipIntersection:0
},{});
const pack=g=>({vertices:g.attributes.position.count,attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,x])=>{
 const b=Buffer.from(x.array.buffer,x.array.byteOffset,x.array.byteLength);
 return [k,{itemSize:x.itemSize,normalized:x.normalized,kind:x.array.constructor.name,bytes:b.length,sha:sha(b),b64:b.toString('base64')}];
}))});
const view=q.views.map(p=>{
 const c=new T.PerspectiveCamera(p.fov,q.frame[0]/q.frame[1],.045,2500);
 c.position.fromArray(p.eye);c.lookAt(...p.look);c.updateMatrixWorld(true);
 return {...p,matrix:[c.matrixWorldInverse.toArray(),c.projectionMatrix.toArray()],
  normalMatrix:new T.Matrix3().getNormalMatrix(c.matrixWorldInverse).toArray(),
  rangeM:c.position.distanceTo(new T.Vector3(...p.look))};
});
const data={floor:pack(land),subject:pack(d.geometry)};
assert(data.subject.vertices/3<=q.maxPairTriangles);
console.log(JSON.stringify({scope:q.scope,three:T.REVISION,frame:q.frame,lights:m.uniforms.rangeSun.value.toArray(),
 packed:data,source,sourceSHA:Object.fromEntries(Object.entries(source).map(([k,v])=>[k,sha(v)])),planSHA:sha(lock),views:view}));
d.dispose();land.dispose();
