import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PrinceStandardSweep} from '../src/render/prince-grassland/standard-sweep.ts';
import {standardPrinceLandscapeRequested,switchStandardPrinceLandscapeURL,STOCK_PRINCE_LANDSCAPE,
 PRINCE_LANDSCAPE_ROUTE,PRINCE_LANDSCAPE_LENS,princeLandscapeState,standardOpenRipplesRequested,sceneryOptions} from '../src/app/scenery-profile.ts';

const pos=(x=-54240,y=79,z=-16620,status='flying')=>({x,y,z,status});
test('retire high only with safe previously submitted and all swept solver samples',()=>{
 const a=new PrinceStandardSweep(pos());a.include(pos(-54245,21));a.include(pos(-54240,80));assert.equal(a.canRetire(),true);
 const b=new PrinceStandardSweep(pos());b.include(pos(-54245,17));b.include(pos(-54240,80));assert.equal(b.canRetire(),false);
 const c=new PrinceStandardSweep(pos());c.include(pos(-54245,79,-16620,'stopped'));assert.equal(c.canRetire(),false);
 const d=new PrinceStandardSweep(pos());d.include(pos(NaN));assert.equal(d.canRetire(),false);
});

test('low shape loss holds before paint unless the complete swept plane box is separated',()=>{
 const a=new PrinceStandardSweep(pos(-55200,3));a.include(pos(-54800,3));assert.equal(a.canRetire(),true);
 const b=new PrinceStandardSweep(pos(-55200,3));b.include(pos(-53800,3));assert.equal(b.canRetire(),false);
 const c=new PrinceStandardSweep(pos(-54418,1));assert.equal(c.canRetire(),false,'airframe reserve must not be dropped at a boundary');
 const d=new PrinceStandardSweep(pos(-54420,1));assert.equal(d.canRetire(),true);
});

test('ordinary readiness is independently opt-out and never composes legacy or mixed study settings',()=>{
 assert(standardPrinceLandscapeRequested(''));
 const route='?departure='+PRINCE_LANDSCAPE_ROUTE+'&scenery=standard&diagnostics';
 assert(standardPrinceLandscapeRequested(route));
 for(const other of ['northCapeStandReview','stockNorthCapeStandReview','northCapeStandReview&stockNorthCapeStandReview'])
  assert(standardPrinceLandscapeRequested(route+'&'+other),other);
 for(const block of ['qa','surveyRelief','inlandRelief','sourceGrassStudy','kingsDryCrownStudy','departure=summerside',
  'scenery=detail','unrecognizedOption',STOCK_PRINCE_LANDSCAPE,PRINCE_LANDSCAPE_LENS])
  assert.equal(standardPrinceLandscapeRequested(route+'&'+block),false,block);
 const source='https://example.invalid/'+route+'&stockGreenGablesHouse';
 const stock=switchStandardPrinceLandscapeURL(source,true,PRINCE_LANDSCAPE_ROUTE);
 assert(new URL(stock).searchParams.has(STOCK_PRINCE_LANDSCAPE));
 const expected=()=>{
  const u=new URL(source);return [...u.searchParams].sort();
 };
 assert.deepEqual([...new URL(switchStandardPrinceLandscapeURL(stock,false,PRINCE_LANDSCAPE_ROUTE)).searchParams].sort(),expected());
 assert.equal(switchStandardPrinceLandscapeURL(source,true,'kings-fields'),source);
 assert(standardOpenRipplesRequested(sceneryOptions(new URL(stock).search)));
 assert(princeLandscapeState(route+'&'+PRINCE_LANDSCAPE_LENS).active);
 assert.equal(princeLandscapeState(route+'&'+PRINCE_LANDSCAPE_LENS+'&'+STOCK_PRINCE_LANDSCAPE).active,false);
});

test('pre-step failure reserves the worst unobserved ordinary frame before any new ground sampling',()=>{
 const lowInside=new PrinceStandardSweep(pos(-54240,19));
 assert(lowInside.canRetire());assert.equal(lowInside.canRetire(true),false);
 assert(new PrinceStandardSweep(pos(-54240,36)).canRetire(true));
 const disjointButEntering=new PrinceStandardSweep(pos(-54425,3));
 assert(disjointButEntering.canRetire());assert.equal(disjointButEntering.canRetire(true),false);
 assert(new PrinceStandardSweep(pos(-54454,3)).canRetire(true));
});
