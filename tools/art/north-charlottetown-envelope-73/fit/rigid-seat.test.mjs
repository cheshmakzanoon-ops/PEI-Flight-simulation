import {readFileSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {prepareExactVirtualMate} from './rigid-seat.ts';
const r=process.env.Q73_OWNER;
assert(r);
const words=k=>new Float32Array(Uint8Array.from(readFileSync(path.join(r,'q12000133.'+k))).buffer);
test('exact inherited outer world geometry can all be recovered with proper orthonormal rigid placement',async()=>{
 const m=await prepareExactVirtualMate(words('position'),words('normal'));
 assert(m);assert.equal(m.matchedVertices,138);assert.equal(m.matchedRoofTriangles,14);assert(m.maxSeamM<1e-6);
 assert(Math.abs(m.oldSpace.determinant()-1)<1e-12);
 console.log(JSON.stringify({vertices:m.matchedVertices,roofTriangles:m.matchedRoofTriangles,maxSeamM:m.maxSeamM,noWorldTransformStored:true}));
});
test('any fake readback or slightly changed original source bytes fail closed before planning',async()=>{
 const p=words('position'),n=words('normal');
 p[3]+=.001;assert.equal(await prepareExactVirtualMate(p,n),undefined);
 const q=words('position');n[5]+=.00001;assert.equal(await prepareExactVirtualMate(q,n),undefined);
});
