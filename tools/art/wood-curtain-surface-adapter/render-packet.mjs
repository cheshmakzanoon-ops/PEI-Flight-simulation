import * as T from 'three';
import assert from 'node:assert/strict';
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js';
import {detachedHost,fixtureGeometry,register,sha,raw,plan} from './fixture.mjs';
import {prepareWoodCurtain,woodCurtainProgramPins} from './wood-curtain-surface.ts';
assert.equal(T.REVISION,'187');
const repo=process.env.PEI_REPO;
if(!repo)throw new Error('Set PEI_REPO to the source checkout');
function expand(vertex,fragment){
 const source={},g={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,createShader:type=>({type}),
  shaderSource:(s,a)=>source[s.type===35633?'vertex':'fragment']=a,compileShader:()=>{},createProgram:()=>({}),
  attachShader:()=>{},bindAttribLocation:()=>{},linkProgram:()=>{}};
 new WebGLProgram({getContext:()=>g},'wood-bank-curtain-owned-draw-laboratory',{
  shaderType:'ShaderMaterial',shaderName:'',precision:'highp',vertexShader:vertex,fragmentShader:fragment,
  defines:{},outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,opaque:true,
  logarithmicDepthBuffer:true,vertexColors:false,numDirLights:0,numPointLights:0,numSpotLights:0,
  numSpotLightMaps:0,numRectAreaLights:0,numHemiLights:0,numLightProbeGrids:0,numDirLightShadows:0,
  numSpotLightShadows:0,numSpotLightShadowsWithMaps:0,numClippingPlanes:0,numClipIntersection:0
 },{});
 for(const w of ['vertex','fragment'])assert(source[w].includes('#define USE_LOGARITHMIC_DEPTH_BUFFER'),w);
 assert(source.fragment.includes('gl_FragDepth = vIsPerspective'));
 return source;
}
const positive=await detachedHost(repo,'plain'), air=await detachedHost(repo,'aerial'),P={};
let U;
for(const [n,f] of Object.entries({plain:positive,aerial:air})){
 assert.deepEqual(f.src.sha,woodCurtainProgramPins);
 const s=await prepareWoodCurtain({owner:f.owner,renderer:f.renderer,scene:f.scene,camera:f.camera,attest:()=>true},f.pin);
 assert(s,'registered synthetic seat not accepted');
 P[n]=expand(f.stock.vertexShader,f.stock.fragmentShader);
 s.withDraw(f.draw,'active',cm=>{
  assert.notEqual(cm,f.stock);
  assert.equal(cm.uniforms.sun,f.uniforms.sun);
  assert.equal(cm.uniforms.peiwcGain.value,1);
  U={axis:cm.uniforms.peiwcAxis.value.toArray(),first:cm.uniforms.peiwcFirst.value,end:cm.uniforms.peiwcEnd.value};
  if(n==='aerial')assert.equal(cm.uniforms.atmosphericLabGain,f.uniforms.atmosphericLabGain);
  P[n+'Active']=expand(cm.vertexShader,cm.fragmentShader);
  if(n==='plain'){
   const M=f.src.plain.slice(0,f.src.plain.indexOf('void main(){'));
   P.mark=expand(cm.vertexShader,M+`
    flat varying int peiwcFacet;uniform int peiwcDiagnostic;
    void main(){
     #include <logdepthbuf_fragment>
     bool q=peiwcDiagnostic==1?peiwcFacet==1&&p.y>-.055:
       (peiwcDiagnostic==2?peiwcFacet==1&&p.y<=-.055:peiwcDiagnostic==3&&peiwcFacet==0);
     gl_FragColor=vec4(vec3(q?1.:0.),1.);
    }`);
  }
 });
 s.withDraw(f.draw,'off',m=>assert.equal(m,f.stock));s.dispose();
}
const shared=positive.src.plain.slice(0,positive.src.plain.indexOf('void main(){'));
P.context=expand(positive.src.vertex,shared+`
 uniform int peiwcProbeMode;
 void main(){
 #include <logdepthbuf_fragment>
 if(peiwcProbeMode>0){gl_FragColor=vec4(vec3(peiwcProbeMode==int(vuv.x)?1.:0.),1.);return;}
 vec3 col=vuv.x<1.5?vec3(.071,.163,.207):(vuv.x<2.5?vec3(.158,.186,.092):vec3(.082,.103,.054));
 col*=.96+.08*noise(p.xz*.009);
 gl_FragColor=vec4(mist(col,distance(cameraPosition,p),p.y),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }
`);
const packed=(g)=>({vertices:g.attributes.position.count,attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{
  itemSize:a.itemSize,sha:sha(raw(a.array)),wire:raw(a.array).toString('base64')
}]))});
const sourceSHA=Object.fromEntries(Object.entries(P).map(([a,p])=>[a,{v:sha(p.vertex),f:sha(p.fragment)}]));
console.log(JSON.stringify({scope:plan.scope,frame:plan.frame,depthFC:2/(Math.log(plan.camera[2]+1)/Math.LN2),
 pins:woodCurtainProgramPins,planSHA:sha(register),views:positive.cp,sourceSHA,programs:P,
 bind:{...U,light:positive.sun.value.toArray()},pin:positive.pin,
 geometries:{curtain:packed(positive.geometry),context:packed(fixtureGeometry('scenery')),below:packed(fixtureGeometry('below'))}}));
