import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SEALED_EAST_DISTRICT as E} from '../src/render/kensington-east-district/authority.ts';
import {makeSealedDistrictSource} from '../src/render/kensington-east-district/qualify-district-material.ts';

test('the district material selects only eleven complete old non-roof wall spans',()=>{
 const selected=[...E.inserts.vertexBody.matchAll(/gl_VertexID>=(\d+)&&gl_VertexID<(\d+)/g)]
  .map(x=>[Number(x[1]),Number(x[2])]).sort(([a],[b])=>a-b);
 assert.deepEqual(selected,[[1788,1794],[5727,5733],[5733,5739],[5793,5799],[5799,5805],
  [13467,13473],[13473,13479],[13491,13497],[13497,13503],[25824,25830],[26292,26298]]);
 for(const [a,b] of selected){
  assert.equal(b-a,6);assert(b<28686);
  // This near wall belongs to a shell with an existing fitted cap.
  assert(b<=25842||a>=25860);
 }
});
test('the new tint fades without replacing the released recess branch',()=>{
 const b=E.inserts.fragmentBody;
 const uniform=b.indexOf('streetStudyMode>0&&streetDistrictPresence>0.');
 const derivative=b.indexOf('dFdx(');
 const closed=b.indexOf('streetStudyFace>0&&roof<.5&&facade<.5&&eaOwner==0');
 assert(uniform>=0&&uniform<derivative&&derivative<closed);
 assert.match(b,/streetDistrictPresence>=1\.\?ward:mix\(c,ward,streetDistrictPresence\)/);
 assert.equal(b.includes('gl_FragDepth'),false);assert.equal(b.includes('discard'),false);
 assert.equal(b.includes('streetStudyMark'),false);
});
test('changed or unverified original shaders do not acquire district ownership',async()=>{
 assert.equal(await makeSealedDistrictSource({vertex:'changed',fragment:'changed'}),undefined);
 assert.equal(await makeSealedDistrictSource({vertex:'',fragment:''}),undefined);
 for(const k of ['vertex','fragment']as const)assert.match(E.pins[k].sha,/^[a-f0-9]{64}$/);
});
