import test from 'node:test';
import assert from 'node:assert/strict';
import {landmarkPreviewCard} from '../src/app/landmark-preview-dispatch.ts';
import {woodDryGradeOption} from '../src/app/wood-dry-grade-option.ts';
const site='wood-islands-harbour',base='https://example.test/flight/';
test('card uses the clicked site and can round-trip only its own exact Wood option',()=>{
 const m=landmarkPreviewCard(base+'?departure=cyyg&diagnostics#overview',site);
 assert(m?.url&&m.status==='available');
 const e=new URL(m.url);
 assert(woodDryGradeOption(e.search).allowed);
 assert.equal(e.hash,'#overview');assert.equal(e.searchParams.get('departure'),site);
 assert(e.searchParams.has('diagnostics'));assert.match(m.description,/aircraft ground contact/);
 const s=landmarkPreviewCard(m.url,site);assert(s?.url&&s.status==='selected');
 assert.match(s.selectedDescription??'',/local aircraft ground contact/);
 const a=new URL(s.url);assert(!a.searchParams.has('woodIslandsDryGrade'));
 assert.equal(a.searchParams.get('departure'),site);
 assert(a.searchParams.has('diagnostics'));
});
test('does not rewrite profile, conflicting previews, duplicate flags or foreign departure controls',()=>{
 for(const q of ['?scenery=detail','?woodIslandsShoreJoin=1','?woodIslandsDryGrade=0',
 '?departure=cyyg&departure=cysu','?woodIslandsDryGrade=1&woodIslandsDryGrade=1']){
  const card=landmarkPreviewCard(base+q,site);
  assert.equal(card?.status,'blocked',q);assert.equal(card?.url,undefined);
 }
 assert.equal(landmarkPreviewCard(base,'eastern-kings'),undefined);
});
