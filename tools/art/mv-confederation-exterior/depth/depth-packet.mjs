import * as T from 'three';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {ferryWorldDepth} from './world-depth.ts';
import {makeConfederationDetached} from '../confederation.ts';
import {createHash} from 'node:crypto';
const W=1200,H=760;
const camera=new T.PerspectiveCamera(53,W/H,.08,350000);
camera.position.set(31,41,266);camera.lookAt(0,9,0);camera.updateMatrixWorld();
const sun=new T.Vector3(-.53,.79,-.3);
const q=makeConfederationDetached(), n=ferryWorldDepth(sun);
const raised=makeConfederationDetached({studyPose:'static-raised-negative-end'});
const plane=new T.PlaneGeometry(2000,2000).toNonIndexed();
const sha=x=>createHash('sha256').update(x).digest('hex');
const vertex=`
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
}`;
const fragment=`
#include <logdepthbuf_pars_fragment>
void main(){
 #include <logdepthbuf_fragment>
 gl_FragColor=vec4(.09,.69,.12,1.);
}
`;
function expand(m){
 const target={};
 const gl={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createShader:t=>({t}),
  shaderSource:(x,s)=>target[x.t===35633?'vertex':'fragment']=s,compileShader:()=>{},
  createProgram:()=>({}),attachShader:()=>{},bindAttribLocation:()=>{},linkProgram:()=>{}};
 new WebGLProgram({getContext:()=>gl},'native-depth',{shaderType:'ShaderMaterial',shaderName:'',precision:'highp',
  vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,defines:{},outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,
  opaque:true,logarithmicDepthBuffer:true,vertexColors:false,numDirLights:0,numPointLights:0,numSpotLights:0,numSpotLightMaps:0,
  numRectAreaLights:0,numHemiLights:0,numLightProbeGrids:0,numDirLightShadows:0,numSpotLightShadows:0,
  numPointLightShadows:0,numClippingPlanes:0,numClipIntersection:0},{});
 return target;
}
const program={conventional:expand(q.material),sharedLog:expand(n.material),stockDepthOccluder:expand({vertexShader:vertex,fragmentShader:fragment})};
const geo=g=>Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>{
 const r=Buffer.from(v.array.buffer,v.array.byteOffset,v.array.byteLength);return [k,{count:v.count,components:v.itemSize,constructor:v.array.constructor.name,normalized:v.normalized,sha:sha(r),b:r.toString('base64')}];
}));
const m0=new T.Matrix4(), models=[128,440].map(z=>camera.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(0,0,-z)));
const a={frame:[W,H],cameraPosition:camera.position.toArray(),logDepthBufFC:2/Math.log2(camera.far+1),
 projectionMatrix:camera.projectionMatrix.toArray(),viewMatrix:camera.matrixWorldInverse.toArray(),
 models:[m0,...models,new T.Matrix4().makeRotationY(Math.PI)].map(m=>({modelMatrix:m.toArray(),modelViewMatrix:camera.matrixWorldInverse.clone().multiply(m).toArray(),normalMatrix:new T.Matrix3().getNormalMatrix(camera.matrixWorldInverse.clone().multiply(m)).toArray()})),
 program,shaders:Object.fromEntries(Object.entries(program).map(([k,v])=>[k,Object.values(v).map(sha)])),
 shipGeometry:geo(q.geometry),raisedGeometry:geo(raised.geometry),candidateGeometryDigests:Object.fromEntries(Object.entries(geo(n.geometry)).map(([k,v])=>[k,v.sha])),
 plane:geo(plane).position};
console.log(JSON.stringify(a));
q.dispose();n.dispose();raised.dispose();plane.dispose();
