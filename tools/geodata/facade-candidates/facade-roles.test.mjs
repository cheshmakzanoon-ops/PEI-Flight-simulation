import {gunzipSync} from 'node:zlib';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authenticateFacadeRoleCandidates,FinishRole} from './facade-roles.ts';
const raw=Uint8Array.from(read(new URL('../../../data/odbl/facade-candidates/role-census.bin',import.meta.url)));
const source=JSON.parse(gunzipSync(read(new URL('../../../data/odbl/facade-candidates/geometry-role-candidates.json.gz',import.meta.url))));
const root=decodeURIComponent(new URL('../../../',import.meta.url).pathname).replace(/\/$/,'');
const atlas=JSON.parse(read(root+'/public/world/buildings/index.json'));
const H=x=>createHash('sha256').update(x).digest('hex');
test('every newly mapped candidate binds exact old tile, row, atlas and explicit fallback',async()=>{
 const expected={house:1,residential:2,row:3,apartments:4,school:5};
 const candidates=await authenticateFacadeRoleCandidates(raw,H(raw));
 assert.equal(candidates.candidateCount,852);assert.equal(candidates.chunkCount,76);
 const tile=new Map(atlas.tiles.map(t=>[t.id,t]));
 for(const row of source.rows){
  const q=tile.get(row.tile),role=candidates.lookup(q.id,q.sha256,q.count,atlas.sha256);
  assert.equal(role(row.ordinal),expected[row.kind]);
  assert.equal(role(-1),FinishRole.Stock);
  assert.equal(role(q.count),FinishRole.Stock);
  assert.equal(candidates.lookup(q.id,q.sha256,q.count+1,atlas.sha256),undefined);
  assert.equal(candidates.lookup(q.id,q.sha256,q.count,'bad'),undefined);
 }
 assert.equal(candidates.lookup('q1200031',tile.get('q1200031').sha256,tile.get('q1200031').count,atlas.sha256),undefined);
});
test('never reads stale digest, duplicate roles, untrusted source or malformed data',async()=>{
 const expect=H(raw);
 assert.equal(await authenticateFacadeRoleCandidates(raw,'bad'),undefined);
 assert.equal(await authenticateFacadeRoleCandidates(raw.subarray(0,raw.length-1),expect),undefined);
 for(const [i,j]of [[0,0],[4,2],[13,4],[46,5],[76,0],[raw.length-1,255]]){
  const a=raw.slice();a[i]=j;
  assert.equal(await authenticateFacadeRoleCandidates(a,H(a)),undefined);
 }
});
test('keeps owned authenticated bytes private',async()=>{
 const a=raw.slice(),d=H(a);const p=authenticateFacadeRoleCandidates(a,d);a.fill(0);
 const q=await p;assert.equal(q.candidateCount,852);
});
