import * as T from 'three';
import assert from 'node:assert/strict';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {makeConfederationDetached,ferryStudioSea,ferryScale} from './confederation.ts';
assert.equal(T.REVISION,'187');
const sha=x=>createHash('sha256').update(x).digest('hex');
const input=readFileSync(new URL('./POSE-PRELOCK.json',import.meta.url));
const lock=JSON.parse(input),[W,H]=lock.frame;
const end=readFileSync(new URL('./END-POSE-REGISTER.json',import.meta.url));
const q=makeConfederationDetached({sun:new T.Vector3(...lock.sun)}),f=ferryStudioSea(),m=q.material;
const r=makeConfederationDetached({sun:new T.Vector3(...lock.sun),studyPose:'static-raised-negative-end'});
function expand(lane,defines) {
 const source={},stub={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createShader:type=>({type}),
  shaderSource:(s,a)=>source[s.type===35633?'vertex':'fragment']=a,
  compileShader:()=>{},createProgram:()=>({}),attachShader:()=>{},bindAttribLocation:()=>{},linkProgram:()=>{}};
 new WebGLProgram({getContext:()=>stub},lane,{
  shaderType:'ShaderMaterial',shaderName:'',precision:'highp',vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,defines,
  outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,opaque:true,
  logarithmicDepthBuffer:false,vertexColors:false,numDirLights:0,numPointLights:0,numSpotLights:0,numSpotLightMaps:0,
  numRectAreaLights:0,numHemiLights:0,numLightProbeGrids:0,numDirLightShadows:0,numSpotLightShadows:0,numPointLightShadows:0,
  numSpotLightShadowsWithMaps:0,numClippingPlanes:0,numClipIntersection:0
 },{});
 return source;
}
const source={original:expand('workbench-exterior',{}),
 mirror:expand('workbench-mirror',{FERRY_STUDIO_MIRROR:1}),
 water:expand('workbench-water',{FERRY_STUDIO_WATER:1})};
const view=[...lock.views,...JSON.parse(end).views].map(g=>{
 const c=new T.PerspectiveCamera(g.fov,W/H,.4,8000);
 c.position.fromArray(g.eye);c.lookAt(...g.look);c.updateMatrixWorld(true);
 const n=new T.Matrix3().getNormalMatrix(c.matrixWorldInverse);
 const reflected=new T.Matrix4().makeScale(1,-1,1);
 const mN=new T.Matrix3().getNormalMatrix(c.matrixWorldInverse.clone().multiply(reflected));
 return {...g,matrix:[c.matrixWorldInverse.toArray(),c.projectionMatrix.toArray()],normalMatrix:n.toArray(),
   mirrorMatrix:reflected.toArray(),mirrorNormal:mN.toArray(),
   rangeM:c.position.distanceTo(new T.Vector3(...g.look))};
});
const pack=geo=>({vertices:geo.attributes.position.count,attrs:Object.fromEntries(Object.entries(geo.attributes).map(([k,x])=>{
 const b=Buffer.from(x.array.buffer,x.array.byteOffset,x.array.byteLength);
 return [k,{itemSize:x.itemSize,normalized:x.normalized,kind:x.array.constructor.name,bytes:b.length,sha:sha(b),b64:b.toString('base64')}];
}))});
const packed={floor:pack(f),subject:pack(q.geometry),raised:pack(r.geometry)};
assert(Math.max(packed.subject.vertices,packed.raised.vertices)/3<=lock.maxTriangles&&lock.maxMeshDraws===1);
const modelBox=q.geometry.boundingBox;
console.log(JSON.stringify({
 scope:'Original detached physical-scale MV Confederation exterior; no game, route or vessel placement',
 three:T.REVISION,frame:lock.frame,lights:m.uniforms.ferrySun.value.toArray(),
 dimensions:ferryScale,bounds:{min:modelBox.min.toArray(),max:modelBox.max.toArray()},spans:q.spans,
 packed,source,
 sourceSHA:Object.fromEntries(Object.entries(source).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([j,q])=>[j,sha(q)]))])),
 planSHA:sha(input),endStudyPlanSHA:sha(end),raisedSpans:r.spans,views:view
}));
q.dispose();r.dispose();f.dispose();
