import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOfflineFacadeIndex as parse,parseVerifiedFacadeIndex as verify} from './read-index.ts';

const R=new URL('./',import.meta.url),I=new URL('../../../../public/world/buildings/index.json',R);
const m=JSON.parse(read(I)),g=read(new URL('cpu-capacity.pwf',R)),
 facts=JSON.parse(read(new URL('INDEX.json',R)));
test('signed row addresses and original scope exactly match the archived 40,859 candidates',()=>{
 const j=parse(g,m);assert(j);assert.equal(j.count,40859);assert.equal(j.tiles.length,288);
 assert.equal(j.get('q11220'),undefined);
 assert.equal(j.get(j.tiles[0].id),j.tiles[0]);assert(Object.isFrozen(j.tiles[0].rows[0]));
 assert(verify(g,m,facts.sha256));assert(!verify(g,m,'1'.repeat(64)));assert.equal(g.length,504748);assert.equal(createHash('sha256').update(g).digest('hex'),facts.sha256);
 assert.deepEqual([1,2,3].map(s=>j.tiles.flatMap(t=>t.rows).filter(r=>s===r.shape).length),[27201,11331,2327]);
 assert.equal(j.tiles.flatMap(t=>t.rows).reduce((n,r)=>n+r.faces,0),205238);
});
test('refuse all malformed headers, tile stamps, rows and overflow instead of loading partial data',()=>{
 for(const [offset,v] of [[0,0],[4,2],[8,g[8]^1],[40,0],[52,g[52]^1],[88,0],[92,4],[93,0],[101,255]]){
  const b=Buffer.from(g);b[offset]=v;assert(!parse(b,m),'mutated byte '+offset);
 }
 assert.equal(parse(g.subarray(0,-1),m),undefined);
 assert.equal(parse(Buffer.concat([g,Buffer.from([0])]),m),undefined);
 assert.equal(parse(g,{...m,sha256:'0'.repeat(64)}),undefined);
 assert.equal(parse(g,{...m,tiles:[...m.tiles,m.tiles[0]]}),undefined);
});
