import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('dated Cape Bear artwork and typed ground outlive an independent native woodland update',()=>{
 const path=new URL('../tools/qa/cape-bear-compound/recorded-dated-bearing-typed.json',import.meta.url);
 const r=JSON.parse(readFileSync(path,'utf-8')),f=r.captures[0],l=f.lifetime,a=f.atomic;
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.outsideRequests,[]);
 assert.equal(r.captures.length,1);assert.equal(f.pins.length,25);assert.equal(f.glError,0);
 assert.ok(f.pinExact&&f.score.exactRestore&&f.score.alphaIdentical&&a.typedSurfaceNeverReplaced&&a.faultImageRestored);
 assert.equal(a.relativeWindowBearing,270);
 assert.equal(f.score.changedKnownFullWaterRGB,0);assert.equal(f.score.crownExteriorRGB,0);
 assert.equal(f.score.shadeExteriorRGB,0);assert.equal(f.score.towerOutsideOldNew,0);
 assert.equal(l.reason,'verified live woodland rebinding');
 assert.equal(l.renewals.length,1);assert.equal(l.rows.length,43);
 const [w]=l.renewals;
 assert.deepEqual([w.local,w.roots,w.shadows],[245,82,113]);assert.equal(w.to.revision-w.from.revision,1);
 assert.ok(l.actualTravelM>105.77&&l.restoreRealTime-w.t>.55);
 assert.equal(l.rows.filter(x=>x.refreshed).length,1);
 assert.ok(l.rows.every((x,i)=>x.shadeSubmissions===1&&x.contact===a.applied&&(i===0||x.t>l.rows[i-1].t)));
 assert.ok(l.stillStock&&l.repeatedStockPixelsExact);assert.equal(l.restoreContact,a.old);
});
