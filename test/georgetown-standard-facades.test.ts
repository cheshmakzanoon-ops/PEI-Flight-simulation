import test from 'node:test';
import assert from 'node:assert/strict';
import {mayTryStandardEnvelope,standardEnvelopeSearch,StandardEnvelopeAttempt} from '../src/ordinary-flight/standard-option.ts';

test('standard Georgetown treatment admits only unmodified scenery options',()=>{
 for(const query of ['','?','?diagnostics','?diagnostics=1','?departure=georgetown-low','?diagnostics=1&departure=georgetown-low','?departure=georgetown-low&diagnostics'])
  assert.equal(standardEnvelopeSearch(query),true,query);
 for(const query of ['?departure=charlottetown','?departure=georgetown-low&neighborhoodFacadeStudy=1','?departure=georgetown-low&buildingShadows',
  '?departure=georgetown-low&scenery=detail','?departure=georgetown-low&sceneryObserver','?departure=georgetown-low&diagnostics&diagnostics=1',
  '?departure=georgetown-low&departure=georgetown-low','?departure=georgetown-low&','?Departure=georgetown-low','?departure=%67eorgetown-low',
  '?departure=georgetown-low#','??','?diagnostics=0','?diagnostics=true'])
  assert.equal(standardEnvelopeSearch(query),false,query);
});

test('only trusted normal Begin at the active Georgetown dispatch can activate',()=>{
 const eligible={trusted:true,dispatch:true,selected:true,exactSite:true};
 assert.equal(mayTryStandardEnvelope(eligible),true);
 for(const key of Object.keys(eligible))assert.equal(mayTryStandardEnvelope({...eligible,[key]:false}),false,key);
});

test('no late attachment to an already started or departed flight',()=>{
 const f=new StandardEnvelopeAttempt();
 const a=f.requestInDispatch()!;
 assert.equal(f.canAttach(a),true);assert.equal(f.requestInDispatch(),undefined);
 f.consume();
 assert.equal(f.canAttach(a),false);assert.equal(f.requestInDispatch(),undefined);
 f.leaveDispatch();const b=f.requestInDispatch()!;
 assert.notEqual(b,a);assert.equal(f.canAttach(a),false);assert.equal(f.canAttach(b),true);
 f.leaveDispatch();assert.equal(f.canAttach(b),false);
});
