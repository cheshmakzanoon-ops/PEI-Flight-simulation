import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWalkSurface,seatPath,plane,LIFT} from './seat.ts';

const p=[{face:377,points:[[.2,.2],[.2,1.9],[1.9,.2]]}];
const f=[
 {face:91,points:[[0,0,0],[0,1,2],[2,3,0]]},
 {face:92,points:[[2,3,0],[0,1,2],[2,8,2]]}
];
test('one clipped plan split across two exact original faces with distinct normals and positive constant lift',()=>{
 const a=seatPath(p,f);
 assert.deepEqual(a.report.originalReceiverFloors,[91,92]);
 assert.equal(a.report.fullyCoveredSourceFaces,1);
 assert(Math.abs(a.report.sourceArea-a.report.typedArea)<1e-6);
 assert(Math.abs(a.report.minLift-LIFT)<3e-6&&Math.abs(a.report.maxLift-LIFT)<3e-6);
 for(let i=0;i<a.result.receiverFace.length;i++){
  const f0=f.find(x=>x.face===a.result.receiverFace[i]);assert(f0);
  const s=plane(f0.points);
  for(let j=i*9;j<i*9+9;j+=3)assert(Math.abs(a.result.position[j+1]-s.y(a.result.position[j],a.result.position[j+2])-LIFT)<3e-6);
 }
});
test('owner holes, duplicated floor, repeated face IDs, wrong transforms and nonfinite inputs fail',()=>{
 assert.throws(()=>seatPath(p,f.slice(0,1)),/incomplete/);
 assert.throws(()=>seatPath(p,[...f,{...f[0],face:99}]),/overlapping/);
 assert.throws(()=>seatPath(p,[...f,f[0]]),/original face/);
 assert.throws(()=>seatPath([{face:1,points:[[0,0],[1,1],[NaN,2]]}],f),/invalid source/);
 const shifted=f.map(r=>({...r, points:r.points.map(([x,y,z])=>[x-8,y,z])}));
 assert.throws(()=>seatPath(p,shifted),/incomplete/);
});
test('old typed inputs unchanged and detached new factory retains no authority or collision',()=>{
 const original=JSON.stringify([p,f]),a=seatPath(p,f),q=makeWalkSurface(a.result,[1000,7000]);
 assert.equal(JSON.stringify([p,f]),original);
 assert.deepEqual(q.position.toArray(),[1000,0,7000]);assert.equal(q.parent,null);
 assert.equal(q.geometry.groups.length,0);assert(q.material.depthWrite&&!q.material.transparent);
 assert.equal(q.geometry.index,null);assert(!q.castShadow&&!q.receiveShadow);assert.equal(q.material.map,null);
 assert.throws(()=>makeWalkSurface(a.result,[Infinity,4]));
 a.result.position[0]=NaN;
 assert(Number.isFinite(q.geometry.attributes.position.getX(0)));
 assert.throws(()=>makeWalkSurface(a.result,[1,4]));
});
