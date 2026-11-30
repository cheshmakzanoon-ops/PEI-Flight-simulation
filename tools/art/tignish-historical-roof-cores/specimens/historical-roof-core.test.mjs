import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BufferGeometry,FrontSide,MeshStandardMaterial,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeTignishHistoricalRoofCore,TIGNISH_HISTORICAL_CORE_ORDINALS,TIGNISH_HISTORICAL_UNMODELED} from './historical-roof-core.ts';
const range=new Map([[48,[-6,19,-7,7]],[354,[-10,10,-7,7]],[371,[-9,9,-5,3]]]);
const H=b=>createHash('sha256').update(b).digest('hex');
const close=(a,b,e)=>Math.abs(a-b)<=e;
const W=b=>Buffer.from(b.array.buffer,b.array.byteOffset,b.array.byteLength);
test('exact geometry only from frozen permitted local coverage, all held or foreign IDs refuse',()=>{
 assert.deepEqual(TIGNISH_HISTORICAL_CORE_ORDINALS,[48,354,371]);assert.deepEqual(TIGNISH_HISTORICAL_UNMODELED,[90,237,262,573]);
 for(const id of [0,158,262,48.01,182,90,237,573,NaN,Infinity,'48',undefined])assert.equal(makeTignishHistoricalRoofCore(id),undefined);
 for(const id of TIGNISH_HISTORICAL_CORE_ORDINALS){
  const m=makeTignishHistoricalRoofCore(id);assert.deepEqual(m.profile.cells,range.get(id));
  assert(m.profile.coefficients.every(Number.isFinite));assert(Object.isFrozen(m.profile.cells)&&Object.isFrozen(m.profile.coefficients));
  assert.equal(m.group.children.length,2);assert.equal(m.group.userData.worldAnchor,false);
  assert.equal(m.group.userData.relativeAcrossOwners,false);
  assert.equal(m.group.userData.surveyedCurrent,false);
  assert.deepEqual(m.group.position.toArray(),[0,0,0]);assert.deepEqual(m.group.quaternion.toArray(),[0,0,0,1]);
  assert.deepEqual(m.group.scale.toArray(),[1,1,1]);m.dispose();
 }
});
test('actual F32 slope/corners, correct upward triangles and bit-exact old relative seam',()=>{
 for(const id of TIGNISH_HISTORICAL_CORE_ORDINALS){
  const m=makeTignishHistoricalRoofCore(id),[a,b]=m.parts,[g,left,right]=m.profile.coefficients;
  const [xl,xr,zl,zr]=m.profile.cells.map(x=>x*.5);
  assert(a.geometry!==b.geometry);assert.equal(a.material,b.material);assert(a.material instanceof MeshStandardMaterial);
  assert.equal(a.material.side,FrontSide);assert.equal(a.material.map,null);assert(!a.material.transparent);
  const verts=([n,d,s,x,z])=>{
   const p=n.geometry.attributes.position,N=n.geometry.attributes.normal,I=n.geometry.index;
   assert(n.geometry instanceof BufferGeometry&&p.array instanceof Float32Array&&N.array instanceof Float32Array&&I.array instanceof Uint16Array);
   assert.equal(p.count,4);assert.equal(N.count,4);assert.equal(I.count,6);
   assert(!n.castShadow&&!n.receiveShadow);
   assert.deepEqual(Object.keys(n.geometry.attributes),['position','normal']);
   for(let i=0;i<p.count;i++){
    const X=p.getX(i),Z=p.getZ(i);
    assert([xl,xr].includes(X)&&[x,z].includes(Z));
    assert(close(p.getY(i),g*X+(s?1:-1)*d*Z,2e-7));
    assert(N.getY(i)>0&&close(Math.hypot(N.getX(i),N.getY(i),N.getZ(i)),1,1e-7));
   }
   for(let i=0;i<6;i+=3){
    const P=[0,1,2].map(k=>new Vector3().fromBufferAttribute(p,I.getX(i+k)));
    const norm=P[1].sub(P[0]).cross(P[2].sub(P[0]));
    assert(norm.y>0&&norm.length()>1);norm.normalize();
    assert(norm.distanceTo(new Vector3().fromBufferAttribute(N,0))<1e-7);
   }
   return [0,1,2,3].filter(i=>p.getZ(i)===0).map(i=>[p.getX(i),W(p).subarray(i*12,i*12+12).toString('hex')]).sort((a,b)=>a[0]-b[0]);
  };
  assert.deepEqual(verts([a,left,true,zl,0]),verts([b,right,false,0,zr]));
  assert(a.geometry.boundingBox.max.z===0&&b.geometry.boundingBox.min.z===0);
  assert(a.geometry.boundingBox.min.y<-.3&&b.geometry.boundingBox.min.y<-.3);
  m.dispose();
 }
});
test('separate objects, deterministic material and disposal cannot affect another study',()=>{
 for(const id of TIGNISH_HISTORICAL_CORE_ORDINALS){
  const a=makeTignishHistoricalRoofCore(id),b=makeTignishHistoricalRoofCore(id);
  assert.notEqual(a.group,b.group);assert.notEqual(a.parts[0].material,b.parts[0].material);
  assert.notEqual(a.parts[0].geometry.attributes.position.array,b.parts[0].geometry.attributes.position.array);
  const expected=H(W(b.parts[0].geometry.attributes.position));
  let clocks=0;
  a.parts[0].geometry.addEventListener('dispose',()=>clocks++);
  a.parts[1].geometry.addEventListener('dispose',()=>clocks++);
  a.parts[0].material.addEventListener('dispose',()=>clocks++);
  a.dispose();a.dispose();assert.equal(clocks,3);assert.equal(a.group.children.length,0);
  assert.equal(H(W(b.parts[0].geometry.attributes.position)),expected);assert.equal(b.group.children.length,2);b.dispose();
 }
});
test('gltf through original Three.js loader preserves each independent original typed role',async()=>{
 for(const id of TIGNISH_HISTORICAL_CORE_ORDINALS){
  const x=readFileSync('models/tignish-'+id+'-historical-roof-core.glb'),
        rec=JSON.parse(readFileSync('models/tignish-'+id+'-artifact.json','utf8'));
  const a=x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);
  assert.equal(H(x),rec.sha256);assert.equal(x.length,rec.bytes);
  const original=makeTignishHistoricalRoofCore(id),replay=await new GLTFLoader().parseAsync(a,'');
  assert.equal(replay.scene.children.length,1);const r=replay.scene.children[0];
  assert.equal(r.children.length,2);assert.deepEqual(r.userData,{name:original.group.name,...original.group.userData});
  assert.deepEqual(r.position.toArray(),[0,0,0]);
  for(const [i,o]of original.parts.entries()){
   const g=r.children[i].geometry,base=o.geometry;
   for(const k of ['position','normal'])assert.deepEqual(W(g.attributes[k]),W(base.attributes[k]));
   assert.deepEqual(W(g.index),W(base.index));
   assert.equal(r.children[i].material.map,null);assert.equal(r.children[i].material.side,FrontSide);
   g.dispose();
  }
  r.children[0].material.dispose();original.dispose();
 }
});
