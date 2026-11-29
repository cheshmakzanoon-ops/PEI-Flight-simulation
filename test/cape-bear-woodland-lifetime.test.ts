import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const capture=(name:string)=>{
 const r=JSON.parse(readFileSync(new URL('../tools/qa/cape-bear-compound/'+name+'.json',import.meta.url),'utf-8'));
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.outsideRequests,[]);
 assert.equal(r.captures.length,1);const c=r.captures[0];
 assert.ok(c.pinExact&&c.score.exactRestore&&c.score.alphaIdentical&&c.atomic.stablePilot);
 assert.equal(c.glError,0);assert.equal(c.pins.length,25);
 return c;
};
test('actual Cape retirement was a global woodland generation, not invalid local caster contents',()=>{
 const c=capture('recorded-woodland-retirement-detail'),g=c.lifetime,a=g.attribution;
 assert.equal(g.reason,'native owner generation changed');
 assert.deepEqual(a.changed,['stock-wood-count','stock-wood-revision','stock-wood-version:stem','stock-wood-version:shape','stock-wood-version:hedgeGround']);
 assert.deepEqual([a.oldStockCount,a.newStockCount,a.oldRevision,a.newRevision],[12452,12597,3,4]);
 assert.equal(a.oldLocal,245);assert.equal(a.newLocal,245);assert.equal(a.moved,245);
 for(const k of ['missing','unknown','duplicate','changedRole'])assert.equal(a[k],0);
 assert.ok(a.terrainVisible&&g.stillStock&&g.repeatedStockPixelsExact);
 assert.equal(g.restoreContact,c.atomic.old);
});
test('typed World contact survives a natural woodland rebind then returns to original on safe unload',()=>{
 const c=capture('recorded-typed-woodland-rebind'),p=c.atomic,g=c.lifetime;
 assert.ok(p.typedSurfaceNeverReplaced&&p.faultImageRestored&&p.secondImageRestored);
 assert.equal(g.reason,'verified live woodland rebinding');
 assert.ok(g.rows.length>=16&&g.actualTravelM>30);
 assert.equal(g.rows.filter(r=>r.refreshed).length,g.renewals.length);
 assert.ok(g.renewals.length>=1);
 for(const w of g.renewals){
  assert.deepEqual([w.local,w.roots,w.shadows],[245,82,113]);
  assert.ok(w.to.revision>w.from.revision);
  assert.equal(w.contact,p.applied);
 }
 const last=g.renewals.at(-1).t;
 assert.ok(g.restoreRealTime-last>.55);
 assert.ok(g.rows.at(-1).t-last>=.5-1e-9);
 assert.ok(g.rows.filter(q=>q.t>=last).length>=6);
 assert.ok(g.rows.every((q,i)=>q.phase==='preview'&&q.shadeSubmissions===1&&q.contact===p.applied&&(!i||q.t>g.rows[i-1].t)));
 assert.ok(g.stillStock&&g.repeatedStockPixelsExact);
 assert.equal(g.restoreContact,p.old);
});
