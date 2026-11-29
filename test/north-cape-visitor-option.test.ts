import {test} from 'node:test';
import assert from 'node:assert/strict';
import {supportedVisitorViewport} from '../src/render/north-cape-visitor-steel/viewport.ts';
import {standardKingsFieldShoulder} from '../src/app/scenery-profile.ts';
import {northCapeVisitorOption} from '../src/app/north-cape-visitor-option.ts';

const route='?departure=northcape-light-low';
test('North Cape steel is local, explicit, and leaves original landmark consent in place',()=>{
 assert.deepEqual(northCapeVisitorOption(route),{requested:false,peerSearch:route});
 assert.deepEqual(northCapeVisitorOption(route+'&diagnostics&northCapeVisitorSteel'),{
  requested:true,peerSearch:route+'&diagnostics'});
 assert.deepEqual(northCapeVisitorOption(route+'&northCapeVisitorSteel&scenery=standard'),{
  requested:true,peerSearch:route+'&scenery=standard'});
});
test('wrong art profile, stock lighthouse, meaningful payload, duplicate and foreign route do not ask for steel',()=>{
 for(const q of [
  route+'&northCapeVisitorSteel=1',route+'&northCapeVisitorSteel&northCapeVisitorSteel',
  route+'&northCapeVisitorSteel&stockNorthCapeLight',route+'&northCapeVisitorSteel&scenery=detail',
  route+'&northCapeVisitorSteel&buildingShadows',route+'&northCapeVisitorSteel&departure=northcape-light-low',
  '?departure=cavendish-dunelands-low&northCapeVisitorSteel','?northCapeVisitorSteel',
  route+'&northCapeVisitorSteel=',route+'&%6eorthCapeVisitorSteel',
 ])assert.deepEqual(northCapeVisitorOption(q),{requested:false,peerSearch:q},q);
});

test('foreign flag cannot enable a different signed route and its ground contact',()=>{
 const q='?departure=kings-sand-dunes&northCapeVisitorSteel';
 const clean='?departure=kings-sand-dunes';
 assert.equal(standardKingsFieldShoulder(new URLSearchParams(clean)),true);
 assert.equal(standardKingsFieldShoulder(new URLSearchParams(q)),false);
 assert.equal(standardKingsFieldShoulder(new URLSearchParams(northCapeVisitorOption(q).peerSearch)),false);
});

test('the bounded browser envelope rejects oversized, malformed and non-Chase aspect paths',()=>{
 assert(supportedVisitorViewport(960,550,1,960/550));
 assert(supportedVisitorViewport(1920,1200,1.5,1280/800));
 assert(supportedVisitorViewport(1080,700,1,1080/700));
 const denied=[
  [959,550,1,960/550],[1921,1200,1.5,1280/800],[1080,549,1,1.6],
  [1920,1201,1.5,1.6],[1080,700,2,1080/700],[1080,700,1,NaN],
  [1080,700,1,1.47],[1080,700,1,1.83],[1080.5,700,1,1.6],
 ];
 for(const [w,h,dpr,a] of denied)assert.equal(supportedVisitorViewport(w,h,dpr,a),false,`${w},${h},${dpr},${a}`);
});
