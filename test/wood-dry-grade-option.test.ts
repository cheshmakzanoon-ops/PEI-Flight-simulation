import test from 'node:test';
import assert from 'node:assert/strict';
import {woodDryGradeOption} from '../src/app/wood-dry-grade-option.ts';
import {reconstructWoodDryDelta} from '../src/render/wood-dry-delta.ts';

test('the literal Wood route opt-in does not change scenery profile or foreign options',()=>{
 for(const q of [
  'departure=wood-islands-harbour&woodIslandsDryGrade=1',
  '?departure=wood-islands-harbour&scenery=standard&woodIslandsDryGrade=1',
  '?departure=wood-islands-harbour&woodIslandsDryGrade=1&diagnostics',
 ]){
  const x=woodDryGradeOption(q); assert(x.allowed);assert(!x.stockSearch.includes('woodIslandsDryGrade'));
  const stock=new URLSearchParams(x.stockSearch);assert.equal(stock.get('departure'),'wood-islands-harbour');
 }
 for(const q of [
  '', '?departure=wood-islands-harbour', '?woodIslandsDryGrade=1',
  '?departure=charlottetown&woodIslandsDryGrade=1',
  '?departure=wood-islands-harbour&scenery=detail&woodIslandsDryGrade=1',
  '?departure=wood-islands-harbour&woodIslandsDryGrade=1&woodIslandsShoreJoin=1',
  '?departure=wood-islands-harbour&woodIslandsDryGrade=0',
  '?departure=wood-islands-harbour&woodIslandsDryGrade=%31',
  '?departure=wood-islands-harbour&woodIslandsDryGrade=1&sceneryObserver',
  '?departure=wood-islands-harbour&woodIslandsDryGrade=1&woodIslandsDryGrade=1',
  '?departure=wood-islands-harbour&departure=wood-islands-harbour&woodIslandsDryGrade=1',
 ])assert.equal(woodDryGradeOption(q).allowed,false,q);
});

test('the shipped delta reconstructs nothing if an exact-length stock source or the owner is missing',async()=>{
 const z=new Uint8Array(37_509),p=new Float32Array(12769*3),e=new Uint16Array(75264);
 assert.equal(await reconstructWoodDryDelta(z,p,e,()=>true),undefined);
 assert.equal(await reconstructWoodDryDelta(z,new Float32Array(3),e,()=>true),undefined);
 assert.equal(await reconstructWoodDryDelta(z,p,e,()=>false),undefined);
 let hits=0;assert.equal(await reconstructWoodDryDelta(z,p,e,()=>++hits===1),undefined);assert.equal(hits,2);
});
