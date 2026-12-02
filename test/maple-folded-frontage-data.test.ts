import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cleanHashes,shader,tail} from '../src/render/maple-lane/fold-frontage/folded-frontage-data.ts';
import {rowPins} from '../src/render/maple-lane/fold-frontage/packed-pins.ts';
const sha=(x:string|Uint8Array)=>createHash('sha256').update(x).digest('hex');
test('folded façade source has no diagnostics and every authored lane matches its packed signature',()=>{
 assert.deepEqual([sha(shader.vertex),sha(shader.fragment)],Array.from(cleanHashes));
 assert.doesNotMatch(shader.vertex+shader.fragment,/foldMode|foldFlat|attribute vec4 foldArt|__peiMapleFoldProof/);
 const data=tail();
 for(const k of ['position','normal','uv','mapleArt'] as const){
  const a=data[k],p=rowPins[k];
  assert(a instanceof Float32Array&&a.length===972*p.width&&a.every(Number.isFinite));
  assert.equal(sha(new Uint8Array(a.buffer)),p.tail);
 }
});
test('authored aperture triangles carry only two signed folded planes and no legacy role codes',()=>{
 const ids=tail().mapleArt,face=new Set();
 for(let i=0;i<ids.length;i+=12){
  const attrs=Array.from(ids.subarray(i,i+4)),[kind,which,bay,source]=attrs;
  assert([1,2,3,4,5].includes(kind));
  assert((which===1&&source===14325&&bay>=0&&bay<2)||(which===2&&source===14337&&bay>=0&&bay<4));
  assert(Number.isInteger(bay));face.add(source);
  assert.deepEqual(Array.from(ids.subarray(i+4,i+8)),attrs);
  assert.deepEqual(Array.from(ids.subarray(i+8,i+12)),attrs);
 }
 assert.deepEqual([...face].sort(),[14325,14337]);
 assert.match(shader.vertex,/gl_VertexID>=28686&&gl_VertexID<29916/);
 assert.match(shader.vertex,/gl_VertexID>=29916&&gl_VertexID<30888/);
});
