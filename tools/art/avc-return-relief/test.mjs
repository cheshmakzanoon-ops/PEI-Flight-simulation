import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {FrontSide} from 'three';
import {makeAvcRelief} from './relief.ts';
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=read(new URL('./author-output/RELIEF.json',import.meta.url));
const R=JSON.parse(read(new URL('./author-output/RECEIPT.json',import.meta.url)));
const Q=JSON.parse(src);
test('real Three output established payload P/E/levels, opaque only, no authored side/datum claim',()=>{
 assert.equal(sha(src),R.detachedPayload);
 const v=makeAvcRelief(Q);
 assert.equal(v.geometry.index.count/3,1685);
 assert.equal(v.geometry.attributes.position.count,1010);
 assert.equal(sha(v.geometry.attributes.position.array),R.typed.P);
 assert.equal(sha(v.geometry.index.array),R.typed.E);
 assert.equal(v.geometry.groups.length,0);
 assert(v.geometry.attributes.normal.array.every(x=>Number.isFinite(x)));
 assert.deepEqual(v.position.toArray(),[5320.069901440739,0,27496.027549774728]);
 assert.equal(v.parent,null);assert(!v.receiveShadow&&!v.castShadow);
 assert.equal(v.material.side,FrontSide);assert(!v.material.transparent);assert.equal(v.material.map,null);
});
test('reference is same footprint and connectivity with only exact old Y; never mutates true source',()=>{
 const before=JSON.stringify(Q),a=makeAvcRelief(Q),b=makeAvcRelief(Q,'old-height-comparator');
 assert.deepEqual(a.geometry.index.array,b.geometry.index.array);
 for(let i=0;i<a.geometry.attributes.position.count;i++){
  const p=a.geometry.attributes.position,q=b.geometry.attributes.position;
  assert.equal(p.getX(i),q.getX(i));assert.equal(p.getZ(i),q.getZ(i));assert.equal(q.getY(i),45.13702392578125);
 }
 assert.equal(JSON.stringify(Q),before);
});
test('reject bad origin, wrong index/face, unknown source height and malformed polygon',()=>{
 assert.throws(()=>makeAvcRelief({...Q,originXZ:[4,9]}),/roof data/);
 assert.throws(()=>makeAvcRelief({...Q,indices:[99999,...Q.indices.slice(1)]}),/geometry ABI/);
 assert.throws(()=>makeAvcRelief({...Q,indices:[Q.indices[0],Q.indices[0],...Q.indices.slice(2)]}),/upward/);
 assert.throws(()=>makeAvcRelief({...Q,vertices:[Q.vertices[0],123,...Q.vertices.slice(2)]}),/source-height/);
});
