/** r187 PBR source expansion on a non-GL sink. No graphics calls. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {REVISION,BufferGeometry,BufferAttribute,Mesh,MeshStandardMaterial,CubeTexture,Scene,SRGBColorSpace,
 ACESFilmicToneMapping,PCFShadowMap} from 'three';
import {WebGLPrograms} from 'three/src/renderers/webgl/WebGLPrograms.js';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {portWallFinish} from './finish.ts';
const H=x=>createHash('sha256').update(x).digest('hex');assert.equal(REVISION,'187');
const q=new BufferGeometry();q.setAttribute('position',new BufferAttribute(new Float32Array(9),3));
q.setAttribute('normal',new BufferAttribute(new Float32Array(9),3));q.setAttribute('color',new BufferAttribute(new Float32Array(9),3));
q.setAttribute('ptFacadeChart',new BufferAttribute(new Float32Array(12),4));q.setAttribute('ptJoineryChart',new BufferAttribute(new Float32Array(12),4));
const env=new CubeTexture();env.isPMREMTexture=true;
env.mipmaps=Array.from({length:8},(_,i)=>({width:1024>>i,height:1024>>i}));
const scene=new Scene();scene.environment=env;
const out={};let calls=0;
const noGPU=Object.seal({VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createProgram:()=>({}),createShader:type=>({type}),
 shaderSource(o,s){assert(!out[o.type]);out[o.type]=s;},compileShader(){calls++;},attachShader(){},bindAttribLocation(){},linkProgram(){},deleteShader(){},deleteProgram(){}});
const renderer={getContext:()=>noGPU,getRenderTarget:()=>null,state:{buffers:{depth:{getReversed:()=>false}}},
 outputColorSpace:SRGBColorSpace,toneMapping:ACESFilmicToneMapping,shadowMap:{enabled:false,type:PCFShadowMap},debug:{checkShaderErrors:false}};
const programs=new WebGLPrograms(renderer,{get:x=>x??null},{has:()=>false},{precision:'highp',logarithmicDepthBuffer:true},{},{numPlanes:0,numIntersection:0});
const lamps={sun:[],directional:[{}],point:[],spot:[],spotLightMap:[],rectArea:[],hemi:[{}],sunShadowMap:[],
 directionalShadowMap:[],pointShadowMap:[],spotShadowMap:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};
const cases={};
for(const [tag,auth]of [['ordinary pbr reference',false],['authored port',true]]){
 const m=new MeshStandardMaterial({vertexColors:false,roughness:.91,metalness:0});if(auth)portWallFinish(m);
 const mesh=new Mesh(q,m),p=programs.getParameters(m,lamps,[],scene,mesh,[]);p.uniforms=programs.getUniforms(m);
 m.onBeforeCompile(p,renderer);assert(!p.vertexColors&&!p.alphaToCoverage&&!p.doubleSided&&p.logarithmicDepthBuffer);
 const w=new WebGLProgram(renderer,programs.getProgramCacheKey(p),p,{releaseStatesOfProgram(){}});
 const V=out[35633],F=out[35632];assert(!V.includes('#define USE_COLOR')&&F.includes('#define USE_ENVMAP'));
 assert(F.includes('ptBand')===auth&&V.includes('ptJoineryChart')===auth);
 assert(!F.includes('#define USE_TRANSMISSION'));
 cases[tag]={V,F,hashes:{V:H(V),F:H(F)}};
 for(const k of Object.keys(out))delete out[k];w.destroy();m.dispose();
}
assert.equal(calls,4);q.dispose();env.dispose();
console.log(JSON.stringify({cases,readOnlySourceEmissions:calls,glContext:false}));
