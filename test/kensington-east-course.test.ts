import {test}from'node:test';import assert from'node:assert/strict';import{eastRun,eastWearingCourse,point}from'../src/render/kensington-east-course/wearing-course.ts';
const p=(u,v,k={})=>({world:point(u,v),vertex:948,distanceM:110,acrossPxM:.19,pixelM:.28,base:[.125,.146,.154],roughness:.98,...k});
const len=Math.hypot(eastRun.start[0]-eastRun.end[0],eastRun.start[1]-eastRun.end[1]);
test('retains existing ribbon bounds and exclusive old owner rows',()=>{
 for(const vertex of [935,966,940.5,Infinity])assert.equal(eastWearingCourse(p(24,1,{vertex})).mix,0);
 for(const [u,v] of [[-1,0],[.5,0],[len-1.9,0],[len+.1,0],[26,3],[42,-4]])assert.equal(eastWearingCourse(p(u,v)).mix,0);
 for(const k of [{distanceM:350},{pixelM:4.4},{pixelM:NaN},{acrossPxM:-.05}])assert.equal(eastWearingCourse(p(45,.7,k)).mix,0);
 assert(eastWearingCourse(p(20,.3)).mix>.84);
});
test('multiscale pigment is bounded matte, seamless and deterministic on the exact road',()=>{
 const area=[];
 for(let u=5;u<len-5;u+=.36)for(let v=-2.72;v<=2.72;v+=.31){
  const a=eastWearingCourse(p(u,v)),b=eastWearingCourse(p(u+1e-4,v));
  assert.deepEqual(a,eastWearingCourse(p(u,v)));
  assert(a.roughness>=.862&&a.roughness<=.981&&a.colour.every(c=>c>0&&c<.24));
  for(let k=0;k<3;k++)assert(Math.abs(a.colour[k]-b.colour[k])<.0001);
  area.push(a.colour[1]);
 }
 assert(Math.max(...area)-Math.min(...area)>.035);
});
test('builds from actual width and source ribbon; broad texture survives finer material fade',()=>{
 const a=eastWearingCourse(p(64,2.5,{pixelM:1.8,acrossPxM:1.6}));
 assert(a.mix>0&&a.mix<.88);
 assert.equal(eastWearingCourse(p(64,2.5,{pixelM:4.4})).mix,0);
 assert.deepEqual(eastWearingCourse(p(64,2.5,{distanceM:980})).colour,[.125,.146,.154]);
});
import {eastRoadSource}from'../src/render/kensington-east-course/exact-road-slice.ts';
import {composeEastCourse}from'../src/render/kensington-east-course/east-course-shader.ts';
test('same authorized vertex draw and no renderer foothold on modified source',()=>{
 const base={vertex:'#include <common>\n#include <begin_vertex>\nvRoadWorld=(modelMatrix*vec4(position,1.)).xz;',
  fragment:'#include <common>\nfloat roadNoise(vec2 p){...}\nfloat px=length(fwidth(vRoadWorld));\n#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,roadPaveRough,roadPaveAmount);'};
 const x=composeEastCourse(base,eastRoadSource);assert(x?.vertex.includes('gl_VertexID>=936&&gl_VertexID<966'));
 assert(x?.fragment.includes('peiEastCourseGain'));assert(!x.fragment.includes('sampler2D'));
 for(const pin of [{...eastRoadSource,position:'0'.repeat(64)},{...eastRoadSource,span:'0'.repeat(64)},{...eastRoadSource,rowCount:9255}])assert.equal(composeEastCourse(base,pin),undefined);
 assert.equal(composeEastCourse({...base,fragment:base.fragment+'\n#include <common>'},eastRoadSource),undefined);
 assert.equal(composeEastCourse(x,eastRoadSource),undefined);
});
