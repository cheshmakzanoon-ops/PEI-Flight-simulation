import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as T from 'three';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';

const [root,mode,newModule,factory]=process.argv.slice(2);
if(!['reference','lod'].includes(mode))throw Error('reference|lod');
const url=p=>pathToFileURL(resolve(root,p));
const api=await import(url('tools/art/new-glasgow-church/forged-tower/forged-finial.ts'));
const surface=await import(url('tools/art/new-glasgow-church/church-core.ts'));
const B=mode==='reference'?api.makeChurchForged():await (await import(pathToFileURL(resolve(newModule))))[factory]();
const floor=surface.churchStudioGround();
const pin=JSON.parse(readFileSync(new URL('./source-views.json',import.meta.url),'utf8'));
const original=pin.view.find(v=>v.name==='scale-only');
if(original.eye.join(',')!=='74,24,-158'||original.aim.join(',')!=='0.7,5.3,-8'||original.fov!==33.6)throw Error('frozen context');
const aim=new T.Vector3(...original.aim),eye=new T.Vector3(...original.eye);
const tangent=eye.clone().sub(aim).applyAxisAngle(new T.Vector3(0,1,0),28*Math.PI/180).add(aim);
const data=[original,{...original,name:'scale-companion',eye:tangent.toArray(),purpose:'Predeclared equal-distance 28 degree horizontal companion, detached only'}];
const dimensions=[984,600];const hash=b=>createHash('sha256').update(b).digest('hex');
const begin=B.retained;
if(begin!==15072||B.geometry.getAttribute('position').count-begin<3||B.geometry.index)throw Error('subject original/ornament range authority');
const additional=(B.geometry.getAttribute('position').count-begin)/3;
if(!Number.isInteger(additional)||mode==='lod'&&additional>720||mode==='reference'&&additional!==12080)throw Error('authored budget');
function display(mat,marker){
 let vertex=mat.vertexShader,fragment=mat.fragmentShader;
 if(marker){
  if(vertex.split('void main()').length!==2||fragment.split('void main()').length!==2)throw Error('original expand anchors');
  vertex='flat out int qaIron;\n'+vertex.replace(/void main\(\)\s*\{/,m=>m+'\n qaIron=gl_VertexID>='+begin+'?1:0;\n');
  const close=fragment.lastIndexOf('}');
  fragment='flat in int qaIron;\n'+fragment.slice(0,close)+
    ' if(qaIron!=0)gl_FragColor=vec4('+(marker>0?'1.,0.,1.':'0.,1.,0.')+',1.);\n'+fragment.slice(close);
 }
 const rec={},gl={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createShader:type=>({type}),
  shaderSource:(s,src)=>rec[s.type===35633?'vertex':'fragment']=src,compileShader:()=>{},
  createProgram:()=>({}),attachShader:()=>{},bindAttribLocation:()=>{},linkProgram:()=>{}};
 new WebGLProgram({getContext:()=>gl},'church-observed-core',{
  shaderType:'ShaderMaterial',shaderName:'',precision:'highp',vertexShader:vertex,fragmentShader:fragment,
  defines:{},vertexColors:false,outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,doubleSided:false,logarithmicDepthBuffer:false,opaque:true,
  hasPositionAttribute:true,numSunLights:0,numSunLightShadows:0,numLightProbeGrids:0,
  numPointLights:0,numSpotLights:0,numDirLights:0,numRectAreaLights:0,numHemiLights:0,
  numPointLightShadows:0,numSpotLightShadows:0,numSpotLightMaps:0,numSpotLightShadowsWithMaps:0,numDirLightShadows:0,
  numClippingPlanes:0,numClipIntersection:0},{});return rec;
}
function geom(g){
 const words=Object.fromEntries(['position','normal','uv','churchRole'].map(k=>{const a=g.getAttribute(k).array;return [k,Buffer.from(a.buffer,a.byteOffset,a.byteLength)]}));
 return {count:g.getAttribute('position').count,
   sha256:Object.fromEntries(Object.entries(words).map(([k,v])=>[k,hash(v)])),
   attrs:Object.fromEntries(Object.entries(words).map(([k,v])=>[k,v.toString('base64')]))};
}
function camera(v){
 const p=new T.PerspectiveCamera(v.fov,984/600,.06,320);
 p.position.fromArray(v.eye);p.lookAt(...v.aim);p.updateMatrixWorld();
 return {...v,view:p.matrixWorldInverse.toArray(),pp:p.projectionMatrix.toArray()};
}
const M=B.material;
console.log(JSON.stringify({rev:T.REVISION,mode,proof:'Detached staged authored New Glasgow thistle at literal small apparent size; original body unchanged, not flight.',
 viewPrelockSha:hash(readFileSync(new URL('./NATIVE-SCOPE.md',import.meta.url))),recipe:{frame:dimensions},
 retained:begin,ornamentTriangles:additional,views:data.map(camera),plan:surface.CHURCH_CORE_PLAN,sections:B.parts??B.sections??{},
 packed:{subject:geom(B.geometry),floor:geom(floor)},shading:{sun:M.uniforms.churchSun.value.toArray(),
 vertex:hash(M.vertexShader),fragment:hash(M.fragmentShader),sources:display(M,0)},
 markers:{A:display(M,1),B:display(M,-1)}}));
B.dispose?.();floor.dispose();
