import assert from 'node:assert/strict';
import test from 'node:test';
import {GEORGETOWN_PREVIEW_VIEWPORTS as P,pickGeorgetownPreviewViewport as pick} from '../src/ordinary-flight/preview-viewport.ts';
test('the original qualified viewport is preserved and the second bounded viewport has its own immutable slot',()=>{
 assert.equal(pick(1200,760,1),P[0]);assert.equal(pick(1280,720,1),P[1]);assert.notEqual(P[0],P[1]);
 assert(Object.isFrozen(P)&&P.every(Object.isFrozen));
});
test('changed or swapped pair, unsupported DPR and arbitrary device dimensions never arm',()=>{
 for (const q of [[1080,700,1],[1200,720,1],[1280,760,1],[1280,720,1.25],[1200,760,2],
  [1280,719,1],[1281,720,1],[NaN,720,1],[Infinity,760,1]])assert.equal(pick(...q),undefined);
});
