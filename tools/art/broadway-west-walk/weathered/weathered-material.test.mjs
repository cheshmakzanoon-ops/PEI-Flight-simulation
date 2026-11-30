import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {WEATHERED_PLAN as P,WEATHERED_ID,WEATHERED_BODY,evaluateWeatheredV2,makeBroadwayWeatheredV2,
 WEATHERED_VERTEX_DECLARATIONS,WEATHERED_VERTEX_BINDINGS,WEATHERED_FRAGMENT_DECLARATIONS,WEATHERED_FINISH,
 weatheredSourceMatches} from './weathered-material.ts';
const M=(station,across=0,side=false,dx=[.15,0],dy=[0,.45])=>evaluateWeatheredV2(station,across,side,{ddx:dx,ddy:dy});
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const luma=a=>a[0]*.2126+a[1]*.7152+a[2]*.0722;
test('weathered ends use physical colour only and share continuous terminal cap/side reflectance',()=>{
 for(const c of [-P.halfWidth,-.41,0,.40,P.halfWidth]){
  for(const [s,L,sign] of [[P.stationUV0,P.endM[0],1],[P.stationUV1,P.endM[1],-1]]){
   const end=M(s,c),first=M(s+sign*L*.01,c);
   assert.equal(end.core,0);assert.equal(M(s+sign*L*.5,c).core,.5);
   assert.equal(M(s+sign*L,c).core,1);assert.deepEqual(end.rgb,M(s,c,true).rgb);
   assert(first.core>0&&first.core<.00031);
   assert(Math.abs(luma(first.rgb)-luma(end.rgb))<.001);
   assert(luma(end.rgb)<luma(M(90,c).rgb)*.86);
  }
 }
});
test('bounded broad non-periodic matte patches survive flight size; small grain attenuates to exactly zero',()=>{
 const wide=[],medium=[];
 for(let s=12;s<151;s+=.163){
  const r=M(P.stationUV0+s,.16),far=M(P.stationUV0+s,.16,false,[.33,0],[0,1.22]);
  assert(r.rgb.every(n=>n>=.065&&n<=.151)&&r.weights[0]>0&&r.weights[2]===0);
  assert(far.weights[0]>0&&far.weights[1]===0&&far.weights[2]===0);
  assert(M(P.stationUV0+s,.16,false,[.002,0],[0,.002]).weights[2]===1);
  wide.push(luma(r.rgb));medium.push(luma(far.rgb));
 }
 for(const result of [wide,medium]){
  const a=result.slice().sort((a,b)=>a-b),p=n=>a[Math.round((a.length-1)*n)];
  assert(p(.90)-p(.10)>.007);assert(avg(a)>.096&&avg(a)<.110);
  assert(avg(result.slice(172).map((v,i)=>Math.abs(v-result[i])))>.004);
 }
 // Coarse footprints remove all synthesized frequency instead of making
 // irregular high-frequency golden speckle or a repeating seam.
 assert.deepEqual(M(60,0,false,[12,0],[0,12]).weights,[0,0,0]);
 assert.deepEqual(M(60,0,false,[12,0],[0,12]).rgb,M(77,0,false,[12,0],[0,12]).rgb);
 assert.throws(()=>M(NaN),/nonfinite/);
});
test('exact Three r187 compile hook extends only material RGB; no depth, blending, texture, or extra lanes',()=>{
 assert.equal(T.REVISION,'187');
 const a=makeBroadwayWeatheredV2();
 assert.equal(a.name,WEATHERED_ID);assert.equal(a.customProgramCacheKey(),WEATHERED_ID);
 assert.deepEqual(a.color.toArray(),WEATHERED_BODY);
 assert(a.depthTest&&!a.depthWrite&&a.depthFunc===T.LessEqualDepth&&a.side===T.DoubleSide&&
  !a.transparent&&!a.alphaToCoverage&&a.opacity===1&&a.colorWrite&&!a.polygonOffset&&!a.map&&!a.normalMap&&!a.alphaMap);
 assert.deepEqual([a.roughness,a.metalness],[.96,0]);
 const old=T.ShaderLib.standard;
 const shaders={vertexShader:old.vertexShader,fragmentShader:old.fragmentShader,uniforms:old.uniforms};a.onBeforeCompile(shaders);
 for(const h of [WEATHERED_FRAGMENT_DECLARATIONS,WEATHERED_FINISH])assert(shaders.fragmentShader.includes(h));
 assert(weatheredSourceMatches(shaders.vertexShader,shaders.fragmentShader));
 assert.equal(shaders.vertexShader.replace(WEATHERED_VERTEX_DECLARATIONS,'').replace(WEATHERED_VERTEX_BINDINGS,''),old.vertexShader);
 assert.equal(shaders.fragmentShader.replace(WEATHERED_FRAGMENT_DECLARATIONS,'').replace(WEATHERED_FINISH,''),old.fragmentShader);
 assert(!/discard|gl_FragDepth|\bgl_FragColor\b|texture[2D]*\s*\(|alphaToCoverage/.test(WEATHERED_FRAGMENT_DECLARATIONS+WEATHERED_FINISH));
 assert(!weatheredSourceMatches(shaders.vertexShader,shaders.fragmentShader.replace('0.211*broad','0.231*broad')));
 assert.throws(()=>a.onBeforeCompile({vertexShader:'',fragmentShader:old.fragmentShader}),/one literal/);
 a.dispose();
});
