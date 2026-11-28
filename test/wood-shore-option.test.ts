import {test} from 'node:test';
import assert from 'node:assert/strict';
import {woodShorePreviewOption as p} from '../src/app/wood-shore-preview-option.ts';
test('Wood option only changes its own narrow explicitly requested Standard route',()=>{
 const route='?departure=wood-islands-harbour';
 assert.deepEqual(p(route),{allowed:false,stockSearch:route});
 assert.deepEqual(p(route+'&diagnostics&woodIslandsShoreJoin=1&scenery=standard'),
   {allowed:true,stockSearch:route+'&diagnostics&scenery=standard'});
 assert.deepEqual(p(route+'&future=1&woodIslandsShoreJoin=1'),
   {allowed:false,stockSearch:route+'&future=1'});
 for(const invalid of ['woodIslandsShoreJoin','woodIslandsShoreJoin=0','woodIslandsShoreJoin=%31',
   '%77oodIslandsShoreJoin=1','woodIslandsShoreJoin=1&woodIslandsShoreJoin=1']){
  const input=route+'&'+invalid;assert.deepEqual(p(input),{allowed:false,stockSearch:input});
 }
 for(const veto of ['departure=cysu','scenery=detail','diagnostics&diagnostics','stockAerialPerspective']){
  const rest=route+'&'+veto;assert.deepEqual(p(rest+'&woodIslandsShoreJoin=1'),{allowed:false,stockSearch:rest});
 }
});
