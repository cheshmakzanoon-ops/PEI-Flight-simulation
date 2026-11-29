import {test} from 'node:test';
import assert from 'node:assert/strict';
import {landmarkPreviewCard} from '../src/app/landmark-preview-dispatch.ts';
import {seacowClayOptions} from '../src/render/seacow-clay-preview/option.ts';

const route='seacow-head-coast',scope='?departure='+route,root='https://flight.example/';
test('keep old scenery option raw and use only literal 1 on one explicit departure',()=>{
 assert.deepEqual(seacowClayOptions(scope),{requested:false,stockSearch:scope});
 assert.deepEqual(seacowClayOptions(scope+'&seacowClayPreview=1'),{requested:true,stockSearch:scope});
 for(const form of ['seacowClayPreview','seacowClayPreview=','seacowClayPreview=%31','seacowClayP%72eview=1',
  'seacowClayPreview=1&seacowClayPreview=1','seacowClayPreview=1&qa=1',
  'seacowClayPreview=1&scenery=detail','seacowClayPreview=1&departure='+route,'seacowClayPreview=1&diagnostics=auto'])
  assert.equal(seacowClayOptions(scope+'&'+form).requested,false,form);
 assert.equal(seacowClayOptions(scope+'&seacowClayPreview=1&diagnostics').requested,true);
 assert.equal(seacowClayOptions('?departure=harbour-low&seacowClayPreview=1').requested,false);
});
test('one explicit reversible Dispatch card; no silent preset merging',()=>{
 const av=landmarkPreviewCard(root,route);
 assert.equal(av?.status,'available');assert.equal(av.url,root+scope+'&seacowClayPreview=1');
 assert.equal(landmarkPreviewCard(av.url,route)?.url,root+scope);
 assert.equal(landmarkPreviewCard(av.url,'souris-town-low'),undefined);
 for(const form of ['?scenery=detail','?seacowClayPreview=%31','?railShinglePreview=1','?departure=x&departure=y'])
  assert.equal(landmarkPreviewCard(root+form,route)?.status,'blocked');
});
