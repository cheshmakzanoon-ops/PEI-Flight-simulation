import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {OCEAN_Y} from '../src/sim/terrain.ts';
import {MONTAGUE_FOUNDATION as F} from '../src/sim/montague-foundation.generated.ts';
import {c,t,oldCoast} from './source-screen.mjs';
import {geometryByLod,traces} from './seat-replay.mjs';
import {exactStockMontagueTraces,buildStockMontagueSeat,disabledStockClearMaterial,ORIGIN,CURVE_ERROR,TRIANGLE_CAP} from './stock-clear-curtain.ts';
const build=(cover=c,terrain=t,segments=oldCoast,d=F.pinCoverDecodedSha256,h=F.pinTerrainSha256)=>
 exactStockMontagueTraces(cover,terrain,d,h,segments);
test('literal six unique old branch chords and every original continuous field knot',()=>{
 const rows=build();assert.equal(rows.length,6);assert.equal(new Set(rows.map(x=>x.stock)).size,6);
 assert.equal(rows.filter(q=>q.ij[0]===2936).length,2);assert(rows.filter(q=>q.ij[0]===2936).every(q=>q.saddleCode===-5/18));
 assert.equal(rows.find(q=>q.ij[0]===2934).saddleCode,-12/11);
 assert.equal(rows.reduce((n,x)=>n+x.points.length-1,0),101);
 for(const row of rows){
  assert(row.bound<=CURVE_ERROR);
  for(const [x,z] of row.points)assert(Math.abs(c.distance(t,x,z))<=1e-9);
  const {ax,az,bx,bz}=row.stock, ends=[row.points[0],row.points.at(-1)];
  assert(ends.some(p=>Math.hypot(p[0]-ax,p[1]-az)<1e-8)&&ends.some(p=>Math.hypot(p[0]-bx,p[1]-bz)<1e-8));
 }
});
test('unknown, measured, altered and ambiguous source or original chords cannot qualify',()=>{
 assert.equal(build(c,t,oldCoast,'wrong'),undefined);
 assert.equal(build(c,t,oldCoast,F.pinCoverDecodedSha256,'wrong'),undefined);
 assert.equal(build({...c,montague:{}},t),undefined);
 assert.equal(build({...c,baywalk:{}},t),undefined);
 assert.equal(build({...c,waterInsets:[{intersects:()=>true}]},t),undefined);
 const copy=c.bytes.slice();copy[2*(2196*c.width+2932)+1]++;
 assert.equal(build({...c,bytes:copy},t),undefined);
 assert.equal(build(c,t,[...oldCoast,traces[0].stock]),undefined);
 assert.equal(build(c,t,oldCoast.filter(x=>x!==traces[0].stock)),undefined);
});
function yFromActualFace(x,z,[a,b,c]){
 const u0=b[0]-a[0],u1=b[2]-a[2],v0=c[0]-a[0],v1=c[2]-a[2],p=x-a[0],q=z-a[2],d=u0*v1-u1*v0;
 if(!d)return;
 const v=(u0*q-u1*p)/d,u=(p*v1-q*v0)/d,w=1-u-v;
 if(Math.min(u,v,w)<-1e-8)return;
 return a[1]*w+b[1]*u+c[1]*v;
}
test('N112 real-source procedural P/E only; every unmodified old facet remains beneath valid overlap after local F32',()=>{
 const near=geometryByLod.find(g=>g.n===112),from=near.seat.positions;
 assert.equal(near.seat.triangleCount,204);assert(near.seat.triangleCount<=TRIANGLE_CAP);
 assert.equal(near.faces.owners.length,1);assert.equal(near.faces.owners[0].key,'22-17');
 assert.equal(near.faces.owners[0].used,48);assert(near.faces.owners[0].preservedExternalLatticeRim);
 assert(near.seat.maxAffineGuard<.004);assert(near.seat.maximumF32Shift<.000008);
 let inspected=0;
 for(let i=0;i<from.length;i+=18){
  const p=from.subarray(i,i+18),mix=(a,b,w)=>a+(b-a)*w;
  assert.equal(p[0],p[6]);assert.equal(p[2],p[8]);
  assert.equal(p[3],p[15]);assert.equal(p[5],p[17]);
  for(const v of [0,.125,.25,.375,.5,.625,.75,.875,1]){
   const x=mix(p[0],p[3],v)+ORIGIN[0],z=mix(p[2],p[5],v)+ORIGIN[2];
   const samples=near.faces.ground.map(f=>yFromActualFace(x,z,f)).filter(a=>a!==undefined);assert(samples.length);
   const base=mix(p[1],p[4],v),top=mix(p[7],p[16],v);
   for(const h of samples){
    assert(Math.min(h,OCEAN_Y)-base>=.09495);assert(top-Math.max(h,OCEAN_Y)>=.09495);
    inspected++;
   }
  }
 }
 assert(inspected>=918);
});
test('no missing original surface or foreign overlapping alternative can silently become a seat',()=>{
 const {ground}=geometryByLod[0].faces;
 assert.equal(buildStockMontagueSeat(traces,[]),undefined);
 assert.equal(buildStockMontagueSeat(traces,ground.slice(0,1)),undefined);
 const foreign=ground.map(f=>f.map(([x,y,z])=>[x,y+.2,z]));
 assert.equal(buildStockMontagueSeat(traces,[...ground,...foreign]),undefined);
});
test('disabled material keeps original shareable uniforms/raster color and avoids clone/source revisions',()=>{
 const originalTexture=new T.Texture(),version=originalTexture.source.version;
 const V='void main(){vec4 w=modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}';
 const F='uniform sampler2D testMap;\nvoid main(){\n#include <logdepthbuf_fragment>\n gl_FragColor=vec4(1.);\n#include <colorspace_fragment>\n}';
 const old=new T.ShaderMaterial({vertexShader:V,fragmentShader:F,side:T.DoubleSide,uniforms:{testMap:{value:originalTexture}}});
 const draft=disabledStockClearMaterial(old);assert(draft);
 assert(draft.uniforms.testMap===old.uniforms.testMap);assert(draft.uniforms.montagueClearOnlyAllowed.value===0);
 assert.equal(draft.depthFunc,T.EqualDepth);assert.equal(draft.depthWrite,false);
 assert(draft.vertexShader.includes('projectionMatrix*modelViewMatrix*vec4(position,1.)'));
 assert(draft.fragmentShader.includes('#include <colorspace_fragment>\n gl_FragDepth=1.0;'));
 assert.equal(old.depthWrite,true);assert.equal(old.vertexShader,V);assert.equal(old.fragmentShader,F);
 assert.equal(originalTexture.source.version,version);
 old.side=T.FrontSide;assert.equal(disabledStockClearMaterial(old),undefined);
 draft.dispose();old.dispose();originalTexture.dispose();
});
