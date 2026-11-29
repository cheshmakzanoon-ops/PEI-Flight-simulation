import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('near-gear native coverage rejects a withdrawn terrain owner before solving or presenting',()=>{
 const path=new URL('../tools/qa/cape-bear-compound/recorded-low-owner-loss.json',import.meta.url);
 const r=JSON.parse(readFileSync(path,'utf-8')),f=r.captures[0],a=f.atomic,g=f.lifetime;
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.outsideRequests,[]);
 assert.equal(r.captures.length,1);assert.equal(f.glError,0);assert.equal(f.pins.length,25);
 assert.ok(f.pinExact&&a.typedSurfaceNeverReplaced&&g.stillStock&&g.repeatedStockPixelsExact);
 assert.equal(g.restoreContact,a.old);
 const [early,late]=f.solverFence;
 assert.deepEqual([early.phase,late.phase],['before','paint']);
 assert.equal(early.last.steps,early.first.steps);
 assert.equal(early.last.before-early.first.before,211);
 assert.equal(late.last.steps-late.first.steps,1);
 assert.equal(late.last.paint-late.first.paint,1);
 for(const o of [early,late]){
  const {first,last}=o;
  assert.ok(first.terrainRole&&!last.terrainRole&&o.presentedRGBAIdentical);
  assert.equal(o.compositorSHA256[0],o.compositorSHA256[1]);
  assert.ok(first.contact&&last.contact&&last.height===a.applied);
  assert.equal(first.f,last.f);assert.equal(first.uiMode,last.uiMode);
  assert.equal(first.canvasFrame,last.canvasFrame);
  assert.equal(first.rendererFrame,last.rendererFrame);
  assert.ok(Math.abs(first.time-last.time)<1e-9);assert.equal(last.acc,0);
  const state=JSON.parse(first.f);
  assert.ok(state.y>a.old+1.4&&state.y<a.applied+1.4);
 }
});
