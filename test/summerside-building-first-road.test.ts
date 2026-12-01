import assert from 'node:assert/strict';
import {test} from 'node:test';
import {firstRoadBracket} from '../src/render/summerside-building/first-road-bracket.ts';
test('an already cleared flight can wait for its first original road bracket but cannot flicker back after a loss',()=>{
 const s=firstRoadBracket();
 for(let i=0;i<44;i++)assert.equal(s.paint('owned-peer-wait'),'stock');
 assert.equal(s.paint('drawing'),'art');assert.equal(s.paint('drawing'),'art');assert.equal(s.paint('owned-peer-wait'),'retire');assert.equal(s.paint('lost'),'retire');
 s.reset();assert.equal(s.paint('owned-peer-wait'),'stock');assert.equal(s.paint('drawing'),'art');
});

test('loss of the authenticated road is never carryable before its first paint',()=>{assert.equal(firstRoadBracket().paint('lost'),'retire');});

test('temporary authenticated wait is capped even before first bracket',()=>{
 const s=firstRoadBracket();
 for(let i=0;i<96;i++)assert.equal(s.paint('owned-peer-wait'),'stock');
 assert.equal(s.paint('owned-peer-wait'),'retire');
});

test('strict near approach looks stock until the first full released road bracket',()=>{
 const s=firstRoadBracket();
 for(let i=0;i<220;i++)assert.equal(s.paint('owned-top-predecessor'),'stock');
 assert.equal(s.paint('drawing'),'art');
 assert.equal(s.paint('owned-top-predecessor'),'retire');
});
