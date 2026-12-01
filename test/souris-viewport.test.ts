import assert from 'node:assert/strict';
import test from 'node:test';
import {sourisViewport} from '../src/render/souris-harbour/viewport.ts';
test('existing Standard Chase Souris 1x door remains valid independently of bookmark',()=>{
 for(const b of [true,false])assert.deepEqual(sourisViewport(1200,760,1,1,1200,760,b),[1200,760]);
 assert.equal(sourisViewport(1200,760,1,.99,1200,760,true),undefined);
 // The original caller still checks the physical canvas CSS rectangle.
 assert.deepEqual(sourisViewport(1200,760,1,1,1199,760,false),[1200,760]);
});
test('only actual capped high-density Souris bookmark uses the original alternate slots',()=>{
 assert.deepEqual(sourisViewport(1800,1140,2,1.5,1200,760,true),[1800,1140]);
 assert.equal(sourisViewport(1800,1140,2,1.5,1200,760,false),undefined);
 assert.equal(sourisViewport(1800,1140,1.5,1.5,1200,760,true),undefined);
 assert.equal(sourisViewport(1800,1140,2,1.5,1199,760,true),undefined);
 assert.equal(sourisViewport(1800,1139,2,1.5,1200,760,true),undefined);
 assert.equal(sourisViewport(2400,1520,2,2,1200,760,true),undefined);
});
