import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const path=(name:string)=>new URL('../tools/qa/cape-bear-yard/'+name+'.json',import.meta.url);
const read=(name:string)=>JSON.parse(readFileSync(path(name),'utf8'));
test('historical yard proof excludes four contradictory stems and independently limits the shown change',()=>{
 const p=read('prelock'),s=read('source-results');
 assert.equal(s.prelockSHA256,createHash('sha256').update(readFileSync(path('prelock'))).digest('hex'));
 assert.equal(p.registeredCandidates.length,8);assert.equal(p.deniedByPrelock.length,19);
 const accepted=s.results.filter(x=>x.qualifiedNumericalOnly);
 assert.equal(accepted.length,4);assert.equal(accepted.reduce((n,x)=>n+x.valid,0),686);
 assert.ok(accepted.every(x=>x.stockPredictedHeightM>=9.99&&x.maxM<=.152));
 assert.ok(s.results.filter(x=>!x.qualifiedNumericalOnly).every(x=>x.maxM>=3.85));
 const paired=[['chase',[[1644,1561],[4392,4178]]],['close',[[22374,18932]]]] as const;
 for(const [name,wanted]of paired){
  const q=read('recorded-native-'+name);
  assert.deepEqual(q.errors,[]);assert.deepEqual(q.outside,[]);
  assert.deepEqual(q.frames.map(k=>[k.score.changedRGB,k.score.rgbOver2]),wanted);
  for(const f of q.frames){
   assert.equal(f.gl,0);assert.equal(f.pins.length,4);assert.equal(f.score.outsideRGB,0);
   assert.ok(f.score.alphaExact&&f.score.exactStockReturn&&f.score.sameCalls&&f.score.sameSubmittedTriangles);
  }
 }
});
