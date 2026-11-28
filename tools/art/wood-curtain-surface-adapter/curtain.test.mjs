import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {takeExactCurtainShaders} from './stock-pin.mjs';
import {detachedHost,raw,sha} from './fixture.mjs';
import {woodCurtainProgramPins,woodCurtainShaderSource,prepareWoodCurtain} from './wood-curtain-surface.ts';
const repo=process.env.PEI_REPO;
assert(repo,'PEI_REPO required for literal current source');
const copy=async(variant='plain',accept)=>{
 const h=await detachedHost(repo,variant),s={owner:h.owner,renderer:h.renderer,scene:h.scene,camera:h.camera,attest:accept??(()=>true)};
 return {...h,s,stage:await prepareWoodCurtain(s,h.pin)};
};
function capture(h,mode='active',draw=h.draw){
 let q=0;
 const m=h.stage.withDraw(draw,mode,v=>{q++;return v;});
 assert.equal(q,1);return m;
}
test('actual extracted plain and aerial digest; only full unique shader permit, stock log chunks stay byte exact',async()=>{
 const s=await takeExactCurtainShaders(repo);
 assert.deepEqual(s.sha,woodCurtainProgramPins);
 for(const v of ['plain','aerial']){
  const c=await woodCurtainShaderSource(s.vertex,s[v],v);
  const stripV=c.vertex.replace('flat varying int peiwcFacet; uniform int peiwcFirst,peiwcEnd;\n','')
    .replace('peiwcFacet=int(gl_VertexID>=peiwcFirst&&gl_VertexID<peiwcEnd);\n ','');
  assert.equal(stripV,s.vertex);
  assert(c.fragment.includes('#include <logdepthbuf_fragment>'));
  assert(c.fragment.includes('#include <tonemapping_fragment>')&&c.fragment.includes('#include <colorspace_fragment>'));
  assert(!/\b(?:discard|gl_FragDepth|sampler2D)\b/.test(c.fragment));
  assert.equal(await woodCurtainShaderSource(s.vertex+' ',s[v],v),undefined);
  assert.equal(await woodCurtainShaderSource(s.vertex,s[v].replace('float strata','float  strata'),v),undefined);
 }
 assert.equal(await woodCurtainShaderSource(s.vertex,s.aerial,'plain'),undefined);
});
test('stock/off is exact, candidate borrows existing textures/wrappers without cloning and scope is log perspective',async()=>{
 let calls=0;
 const h=await copy('aerial',d=>{calls++;return d.group===null;});
 const p=h.geometry.attributes.position,u=h.geometry.attributes.uv,p0=sha(raw(p.array)),u0=sha(raw(u.array));
 const before=h.stock.version, old=h.stock.fragmentShader;
 assert(h.stage);
 assert.equal(capture(h,'off'),h.stock);assert.equal(calls,0);
 for(const mode of ['neutral','active']){
  h.stage.withDraw(h.draw,mode,c=>{
   assert.notEqual(c,h.stock);assert.equal(c.uniforms.sun,h.sun);assert.equal(c.uniforms.clock,h.clock);
   assert.equal(c.uniforms.atmosphericLabGain,h.air);assert.equal(c.uniforms.peiwcGain.value,mode==='active'?1:0);
   assert.equal(c.uniforms.peiwcFirst.value,12);assert.equal(c.uniforms.peiwcEnd.value,24);
   assert.equal(c.uniforms.peiwcAxis.value.z,1);assert.equal(c.uniforms.peiwcAxis.value.w,0);
   assert.equal(h.owner.material,h.stock);
  });
 }
 assert.equal(h.stock.version,before);assert.equal(h.stock.fragmentShader,old);assert.equal(h.stock.uniforms,h.uniforms);
 assert.equal(sha(raw(p.array)),p0);assert.equal(sha(raw(u.array)),u0);
 const a=Object.create(h.camera);assert.equal(capture(h,'active',{...h.draw,camera:a}),h.stock);
 h.camera.far=5000;assert.equal(capture(h),h.stock);
 h.camera.far=350000;
 h.stage.dispose();assert.equal(capture(h),h.stock);
});
test('nonmatching whole-peer, real stock vertex slice, UV, group and geometry/version/tamper cannot be leased',async()=>{
 const h=await copy();assert(h.stage);
 const p=h.pin,g=h.geometry;
 for(const v of [{first:13},{end:25},{first:0,end:300},{uvSHA256:'a'.repeat(64)},{slicePositionSHA256:'c'.repeat(64)},{
  positionSHA256:'b'.repeat(64)},{vertices:42},{variant:'aerial'}])
  assert.equal(await prepareWoodCurtain(h.s,{...p,...v}),undefined,JSON.stringify(v));
 assert.equal(capture(h,'active',{...h.draw,group:{start:0,count:36,materialIndex:0}}),h.stock);
 const pa=g.attributes.position,orig=pa.array;
 pa.array=orig.slice();assert.equal(capture(h),h.stock);pa.array=orig;
 const x=orig[0];orig[0]=Math.fround(x+1/128); // complementary span, not the approved seaward quad
 assert.equal(capture(h),h.stock);
 orig[0]=x;assert.notEqual(capture(h),h.stock);
 pa.needsUpdate=true;assert.equal(capture(h),h.stock);
 h.stage.dispose();
});
test('group/UV/transform/opaque-flag and third-party programs fail before selection',async()=>{
 const h=await copy();assert(h.stage);
 h.geometry.addGroup(0,36,0);assert.equal(capture(h),h.stock);h.geometry.clearGroups();
 h.owner.position.set(.01,0,0);assert.equal(capture(h),h.stock);h.owner.position.set(0,0,0);
 h.stock.transparent=true;assert.equal(capture(h),h.stock);h.stock.transparent=false;
 h.stock.alphaToCoverage=true;assert.equal(capture(h),h.stock);h.stock.alphaToCoverage=false;
 const U=h.uniforms.sun;h.uniforms.sun={value:U.value};assert.equal(capture(h),h.stock);h.uniforms.sun=U;
 h.stock.clipping=true;assert.equal(capture(h),h.stock);h.stock.clipping=false;
 h.stock.onBeforeCompile=()=>{};assert.equal(capture(h),h.stock);h.stock.onBeforeCompile=T.Material.prototype.onBeforeCompile;
 const A=capture(h);assert.notEqual(A,h.stock);
 A.uniforms.peiwcFirst.value=0;assert.equal(capture(h),h.stock);
 h.stage.dispose();
});
test('disallowed/mutating/refused proof, nested lease, and draw failure all leave single untouched stock and gain off',async()=>{
 let allowed=false,bad=false;
 const h=await copy('plain',()=>{if(bad)throw Error('read failed');return allowed;});
 assert.equal(capture(h),h.stock);allowed=true;bad=true;assert.equal(capture(h),h.stock);bad=false;
 let held;
 assert.throws(()=>h.stage.withDraw(h.draw,'active',m=>{
  held=m;
  assert.equal(m.uniforms.peiwcGain.value,1);
  assert.equal(capture(h),h.stock);
  throw Error('direct draw failed');
 }),/direct draw failed/);
 assert.equal(held.uniforms.peiwcGain.value,0);
 assert.equal(capture(h),held);
 h.stage.dispose();assert.equal(capture(h),h.stock);
});
