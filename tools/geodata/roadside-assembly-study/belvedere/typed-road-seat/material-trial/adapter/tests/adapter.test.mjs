import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import { BufferAttribute,BufferGeometry, Group, Mesh, MeshBasicMaterial, Scene } from 'three';
import {PINS} from '../src/pins.ts';
import {prepareOptionalBelvedere} from '../src/road-join-adapter.ts';
const bank=process.env.PEI_SIGNED_BENCH_BANK;
assert(bank);
const bytes=u=>new Uint8Array(u.buffer,u.byteOffset,u.byteLength);
const sha=u=>createHash('sha256').update(bytes(u)).digest('hex');
const delta=readFileSync(new URL('../art/belvedere-796-delta.bin',import.meta.url));
function fixture(){
 const load=(bank0)=>{
  const g=new BufferGeometry();
  for(const [key,e]of Object.entries(bank0)){
   const b=readFileSync(resolve(bank,e.file));assert.equal(sha(b),e.sha256);
   const data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
   const attr=new BufferAttribute(new globalThis[e.scalar](data),key==='index'?1:key==='uv'||key==='roadSurface'?2:3,key==='roadSurface');
   if(key==='index')g.setIndex(attr);else g.setAttribute(key,attr);
  }
  return g;
 };
 const scene=new Scene(),group=new Group(),road=new Mesh(load(PINS.roadOld),new MeshBasicMaterial()),ground=new Mesh(load(PINS.ground),new MeshBasicMaterial());
 scene.add(group,ground);group.add(road);
 for(const [m,a]of [[road,PINS.oldRoadMatrix],[ground,PINS.terrainMatrix]]){
  m.matrixAutoUpdate=false;m.matrix.fromArray(a);
 }
 scene.updateMatrixWorld(true);
 const options={scene,road,ground,profile:'scenery-observer',virtualSourceSHA:'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1',roadTile:'1,5',terrainTile:'16-16',terrainBand:112,current:()=>true};
 return {options,scene,road,ground,group};
}
test('exact signed active banks return the small optional geometry, but never assign the sole road draw',async()=>{
 const {options,road}=fixture(),old=road.geometry;
 const out=await prepareOptionalBelvedere(options,delta);
 assert.equal(out.state,'ready');assert(out.sourceGuard());assert.equal(road.geometry,old);
 assert.deepEqual(Object.keys(out.geometry.attributes).sort(),['color','normal','position','roadSurface']);
 const output=[...Object.entries(out.geometry.attributes),['index',out.geometry.index]];
 for(const [key,a]of output)assert.equal(sha(a.array),PINS.candidate[key].sha256);
 assert.equal(out.geometry.index.count,37365);
 assert(out.geometry.boundingSphere.radius>0);
});
test('ordinary profile, unavailable owner, source variant, and alternate optional crossing remain stock',async()=>{
 for(const field of [{profile:'standard'},{terrainBand:111},{virtualSourceSHA:'else'},{current:()=>false}]){
  const {options}=fixture();assert.equal((await prepareOptionalBelvedere({...options,...field},delta)).state,'stock');
 }
 const {options,group,road}=fixture();
 road.geometry.setAttribute('crossingSlot',new BufferAttribute(new Uint8Array(37260),1));
 assert.equal((await prepareOptionalBelvedere(options,delta)).state,'stock');
 road.geometry.deleteAttribute('crossingSlot');group.visible=false;
 assert.equal((await prepareOptionalBelvedere(options,delta)).state,'stock');
});
test('corrupt tail payload, altered road lanes, and a stretched actual receiver stay stock',async()=>{
 const p=delta.slice();p.set(delta);const wrong=Uint8Array.from(p);wrong[wrong.length-1]^=1;
 const {options,road,ground,scene}=fixture();
 assert.equal((await prepareOptionalBelvedere(options,wrong)).state,'stock');
 road.geometry.getAttribute('normal').array[0]+=0.01;
 assert.equal((await prepareOptionalBelvedere(options,delta)).state,'stock');
 const f=fixture();f.ground.matrix.elements[14]+=1/4096;f.scene.updateMatrixWorld(true);
 assert.equal((await prepareOptionalBelvedere(f.options,delta)).state,'stock');
});
test('caller stale epoch, unsigned bytes mutation, or changed owner is rejected after asynchronous candidate preparation',async()=>{
 const f=fixture(), candidate=await prepareOptionalBelvedere(f.options,delta);
 assert.equal(candidate.state,'ready');assert(candidate.sourceGuard());
 f.ground.geometry.getAttribute('uv').array[0]+=1/4096;
 assert(!candidate.sourceGuard());
 const b=fixture();const out=prepareOptionalBelvedere(b.options,delta);
 b.road.geometry.getAttribute('position').array[0]+=0.25;
 assert.equal((await out).state,'stock');
});
import {BelvedereTrial} from '../src/road-join-trial.ts';
test('trial never mounts early, uses one leased owner and atomically restores on loss',async()=>{
 const f=fixture(), t=new BelvedereTrial(),stock=f.road.geometry;
 let allowed=true;
 assert(await t.stage(f.options,delta));
 assert.equal(f.road.geometry,stock);
 assert(t.enter(()=>allowed));
 assert.notEqual(f.road.geometry,stock);
 assert(t.validate());
 allowed=false;
 assert(!t.validate());
 assert.equal(f.road.geometry,stock);
 assert.equal(t.state.mode,'stock');
});
test('cancelled async result cannot mount and teardown never overwrites an outside owner',async()=>{
 const f=fixture(),a=new BelvedereTrial();
 const pending=a.stage(f.options,delta);a.clear('cancelled');
 assert(!(await pending));assert(!a.enter(()=>true));
 assert(await a.stage(f.options,delta));assert(a.enter(()=>true));
 const external=new BufferGeometry();
 f.road.geometry=external;
 assert(!a.validate());
 assert.equal(f.road.geometry,external);
});
