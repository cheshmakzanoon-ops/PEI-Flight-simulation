import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {BufferAttribute,BufferGeometry,Mesh,MeshStandardMaterial} from 'three';
import {SourisCornerSession} from '../src/render/souris-road-join/session.ts';
import {prepareSourisCorner,SOURIS_JOIN_MATERIAL} from '../src/render/souris-road-join/geometry.ts';
const bank=readFileSync(new URL('./fixtures/souris-road-tile-v1.bin.gz',import.meta.url));
assert.equal(createHash('sha256').update(bank).digest('hex'),'88435864bac1c3802d6298cb6ca46cd2d39397fcbd4e9da3f399faeefec83c08');
const original=gunzipSync(bank),N=8424;
const yes=()=>true,no=()=>false;
function setup(){
 const g=new BufferGeometry();let offset=0;
 for(const k of ['position','normal','color','roadSurface'] as const){
  const u=k==='roadSurface',n=N*(u?2:12),buf=Uint8Array.from(original.subarray(offset,offset+n)).buffer;
  g.setAttribute(k,new BufferAttribute(u?new Int8Array(buf):new Float32Array(buf),u?2:3,u));
  offset+=n;
 }
 assert.equal(offset,original.length);
 g.computeBoundingSphere();
 const m=new MeshStandardMaterial(),mesh=new Mesh(g,m);mesh.position.set(72500,0,17500);
 const sourceRoad='72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1';
 const current=()=>mesh.geometry===g&&mesh.material===m;
 const owner={mesh,geometry:g,material:m,sourceRoad,current};
 const inputs={sourceRoad,current,material:SOURIS_JOIN_MATERIAL,translation:[72500,0,17500]};
 return {g,m,mesh,owner,inputs,session:new SourisCornerSession<object>(),flight:{}};
}
test('a signed Souris corner adds one triangle and leaves every stock attribute word and bounds intact',async()=>{
 const {g,inputs}=setup(),a=await prepareSourisCorner(g,inputs);
 assert(a?.exact());
 for(const k of ['position','normal','color','roadSurface']){
  const old=g.getAttribute(k),next=a.geometry.getAttribute(k);
  assert.equal(old.count,8424);assert.equal(next.count,8427);
  assert.deepEqual(next.array.slice(0,old.array.length),old.array);
  assert.notEqual(next.array.buffer,old.array.buffer);
 }
 assert(g.boundingSphere?.equals(a.geometry.boundingSphere!));
 assert.deepEqual([...a.geometry.getAttribute('roadSurface').array.slice(-6)],[0,64,127,64,127,64]);
 a.dispose();
});
test('invalid route owner, matrix, material or a single source bank word does not qualify',async()=>{
 const {g,inputs}=setup();
 assert.equal(await prepareSourisCorner(g,{...inputs,translation:[72501,0,17500]}),undefined);
 assert.equal(await prepareSourisCorner(g,{...inputs,material:'other'}),undefined);
 assert.equal(await prepareSourisCorner(g,{...inputs,current:no}),undefined);
 g.getAttribute('roadSurface').array[5]^=1;
 assert.equal(await prepareSourisCorner(g,inputs),undefined);
});
test('early real Start remains stock even after proof completes; a new dispatch can qualify',async()=>{
 const {g,mesh,owner,session,flight}=setup();
 const pending=session.wait(yes,()=>owner);assert.equal(session.snapshot(true,yes),undefined);
 await pending;
 session.draw(flight,yes,()=>assert.equal(mesh.geometry,g));
 session.reset();await session.wait(yes,()=>owner);const start=session.snapshot(true,yes);assert(start);
 start(flight);let count=0;
 session.draw(flight,yes,()=>{count++;assert.equal(mesh.geometry.getAttribute('position').count,8427);});
 assert.equal(mesh.geometry,g);assert.equal(count,1);
});
test('scope or view change stays stock on return, and native errors restore without duplicate draws',async()=>{
 const {g,mesh,owner,session,flight}=setup();
 await session.wait(yes,()=>owner);const start=session.snapshot(true,yes);assert(start);start(flight);
 let count=0;
 assert.throws(()=>session.draw(flight,yes,()=>{count++;throw Error('real renderer');}),/real renderer/);
 assert.equal(mesh.geometry,g);assert.equal(count,1);
 session.draw(flight,no,()=>assert.equal(mesh.geometry,g));
 session.draw(flight,yes,()=>assert.equal(mesh.geometry,g));
});
