/** Source capture only: real Three r187 compiler parameter/expansion code with a non-GL sink. */
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {REVISION,Mesh,FogExp2,Scene,PCFShadowMap,ACESFilmicToneMapping,SRGBColorSpace} from 'three';
import {WebGLPrograms} from 'three/src/renderers/webgl/WebGLPrograms.js';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {makeAsphaltFinish,seatedRoadOriginal} from './asphalt-finish.ts';
import {originalDetachedSurface} from './seat-carrier.ts';
const H=x=>createHash('sha256').update(x).digest('hex');
assert.equal(REVISION,'187');
const m=JSON.parse(read('PAVED-CHART.json')).chart,s=JSON.parse(read('ROAD-SEAT.json'));
const old=seatedRoadOriginal(),mat=makeAsphaltFinish(m),roles=makeAsphaltFinish(m,{witness:true});
const geometry=originalDetachedSurface(s.vertices,true),scene=new Scene();
scene.fog=new FogExp2(0x84939a,.0075);
const out={};
let calls=0;
const noGPU=Object.seal({VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createProgram:()=>({}),
 createShader:type=>({type}),shaderSource(o,s){assert(!out[o.type]);out[o.type]=s;},
 compileShader(){calls++;},attachShader(){},bindAttribLocation(){},linkProgram(){},deleteShader(){},deleteProgram(){}});
const renderer={getContext:()=>noGPU,getRenderTarget:()=>null,state:{buffers:{depth:{getReversed:()=>false}}},
 outputColorSpace:SRGBColorSpace,toneMapping:ACESFilmicToneMapping,shadowMap:{enabled:true,type:PCFShadowMap},
 debug:{checkShaderErrors:false}};
const programs=new WebGLPrograms(renderer,{get:()=>null},{has:()=>false},{precision:'highp',logarithmicDepthBuffer:true},{},{numPlanes:0,numIntersection:0});
const counts={sun:[],directional:[{}],point:[],spot:[],spotLightMap:[],rectArea:[],hemi:[{}],sunShadowMap:[],
 directionalShadowMap:[{}],pointShadowMap:[],spotShadowMap:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};
const suits={};
for(const [key,material] of [['original',old],['finish',mat.material],['withRoleEndpoints',roles.material]]){
 const mesh=new Mesh(geometry,material);mesh.receiveShadow=true;
 const param=programs.getParameters(material,counts,[{}],scene,mesh,[]);
 param.uniforms=programs.getUniforms(material);
 material.onBeforeCompile(param,renderer);
 assert(param.vertexColors&&!param.vertexAlphas&&!param.doubleSided&&param.logarithmicDepthBuffer&&!param.alphaToCoverage);
 assert(param.numDirLights===1&&param.numDirLightShadows===1&&param.numHemiLights===1&&param.fogExp2);
 const w=new WebGLProgram(renderer,programs.getProgramCacheKey(param),param,{releaseStatesOfProgram(){}});
 assert(w);const V=out[35633],F=out[35632];
 assert(V.startsWith('#version 300 es')&&F.startsWith('#version 300 es'));
 assert(F.includes('#define TONE_MAPPING')&&F.includes('#define USE_LOGARITHMIC_DEPTH_BUFFER')&&F.includes('#define USE_SHADOWMAP'));
 assert(V.includes('#define USE_COLOR')&&F.includes('#define USE_COLOR')&&!V.includes('#define DOUBLE_SIDED')&&!F.includes('#define DOUBLE_SIDED'));
 assert(F.includes('sfRoadST')===(key!=='original'));
 suits[key]={V,F,hashes:{V:H(V),F:H(F)}};
 for(const k of Object.keys(out))delete out[k];w.destroy();
}
assert.equal(calls,6);
mat.dispose();roles.dispose();old.dispose();geometry.dispose();
console.log(JSON.stringify({cases:suits,readOnlySourceEmissions:calls,glContext:false}));
