import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forestViewportMode as mode} from '../src/render/georgetown-woodland-air/viewport.ts';
import {landmarkPreviewCard} from '../src/app/landmark-preview-dispatch.ts';

test('Georgetown viewport selects only the two exact audited render targets',()=>{
 assert.equal(mode(1200,760,1),'desktop-1200x760-1x');
 assert.equal(mode(1440,912,1.5),'retina-960x608-1.5x');
 assert.equal(1440/912,1200/760);
 const unsupported: [number,number,number][]=[
  [1439,912,1.5],[1440,911,1.5],[1440,913,1.5],[1440,912,1],[1440,912,2],
  [1200,760,1.5],[1920,1200,1.5],[960,608,1.5],[0,0,0],[NaN,760,1],
 ];
 for(const args of unsupported)assert.equal(mode(...args),undefined);
});

test('Georgetown Dispatch still needs explicit consent and states the two tested viewport formats',()=>{
 const route='georgetown-low',original='https://example.test/?departure='+route;
 const card=landmarkPreviewCard(original,route);
 assert.equal(card?.status,'available');
 assert.match(card?.description??'',/1,200 × 760.*960 × 608/);
 assert.equal(landmarkPreviewCard(card?.url??'',route)?.status,'selected');
 assert.equal(landmarkPreviewCard(original+'&georgetownWoodlandAir=0',route)?.status,'blocked');
});
