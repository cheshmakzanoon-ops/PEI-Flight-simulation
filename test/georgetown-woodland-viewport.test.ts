import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forestViewportMode as mode,forestViewportDeviceStillMatches as live} from '../src/render/georgetown-woodland-air/viewport.ts';
import {landmarkPreviewCard} from '../src/app/landmark-preview-dispatch.ts';

test('Georgetown viewport selects only the three exact audited render targets',()=>{
 assert.equal(mode(1200,760,1),'desktop-1200x760-1x');
 assert.equal(mode(1440,912,1.5),'retina-960x608-1.5x');
 assert.equal(mode(1280,720,1),'wide-1280x720-1x');
 assert.equal(1440/912,1200/760);
 const unsupported: [number,number,number][]=[
  [1279,720,1],[1280,719,1],[1280,720,1.5],[1920,1080,1.5],
  [1439,912,1.5],[1440,911,1.5],[1440,913,1.5],[1440,912,1],[1440,912,2],
  [1200,760,1.5],[1920,1200,1.5],[960,608,1.5],[0,0,0],[NaN,760,1],
 ];
 for(const args of unsupported)assert.equal(mode(...args),undefined);
});

test('Georgetown Dispatch still needs explicit consent and states the three tested viewport formats',()=>{
 const route='georgetown-low',original='https://example.test/?departure='+route;
 const card=landmarkPreviewCard(original,route);
 assert.equal(card?.status,'available');
 assert.match(card?.description??'',/1,200 × 760.*1,280 × 720.*960 × 608/);
 assert.equal(landmarkPreviewCard(card?.url??'',route)?.status,'selected');
 assert.equal(landmarkPreviewCard(original+'&georgetownWoodlandAir=0',route)?.status,'blocked');
});

test('wide layout checks current CSS size and hardware DPR, not a cached renderer ratio',()=>{
 const wide=mode(1280,720,1)!;
 assert(live(wide,1280,720,1));
 assert(!live(wide,1280,720,1.25));
 assert(!live(wide,1280,721,1));
 assert(!live(wide,1200,760,1));
 assert(live(mode(1440,912,1.5)!,960,608,2)); // legacy audited entry/retirement unchanged
});
