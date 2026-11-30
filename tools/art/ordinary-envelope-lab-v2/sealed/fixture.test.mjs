import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {arms,fixedCamera,FAR,FOV,gainOf,grade,H,isArm,isView,makeLab,NEAR,screenFootprint,screenEligible,views,W} from './model.ts';
import {attachWallV2} from './wall-art-v2.ts';
import {shellWallLane} from './wall-layout.ts';
const lab=makeLab();
const hash=x=>createHash('sha256').update(x).digest('hex');
test('uses unchanged existing generic production vertex / fragment and the exact independent V2 source',()=>{
 assert.equal(THREE.REVISION,'187');
 assert.equal(hash(lab.stock.vertexShader),'0d53b72c008f4b429c6569b02263f2c8e25a99c6ccbc344b4dbdebb607c20ac5');
 assert.equal(hash(lab.stock.fragmentShader),'cfc44caaca0bf2cdb0e2ba67800b16be29e16b4605d35d07b91422f27e1bae5d');
 const authored=attachWallV2(lab.stock.vertexShader,lab.stock.fragmentShader);
 assert.ok(authored);
 assert.equal(lab.coat.vertexShader,authored.vertexShader);
 assert.equal(lab.coat.fragmentShader,authored.fragmentShader);
 assert.equal(attachWallV2(authored.vertexShader,authored.fragmentShader),undefined);
 assert.equal(authored.vertexShader.split('gl_Position=')[1],lab.stock.vertexShader.split('gl_Position=')[1]);
 const main=authored.fragmentShader.split('uniform float peiEnvelopeLook;')[1].split(' void main(){')[0];
 assert(!/\b(?:discard|texture|sampler|gl_FragDepth|gl_FragColor|dFdx|dFdy|fwidth)\b/.test(main));
 for(const anchor of ['#include <logdepthbuf_fragment>','#include <tonemapping_fragment>','#include <colorspace_fragment>','c*=.61+.51*k;'])
  assert.equal(authored.fragmentShader.split(anchor).length,lab.stock.fragmentShader.split(anchor).length);
 for(const key of ['vertexColors','depthFunc','depthTest','depthWrite','side','opacity','transparent','blending','toneMapped','fog','lights','clipping','polygonOffset','alphaTest','glslVersion'])
  assert.equal(lab.coat[key],lab.stock[key],key);
 assert.deepEqual(lab.stock.uniforms,{});
 assert.deepEqual(lab.coat.uniforms,{peiEnvelopeLook:{value:0}});
 assert.equal(attachWallV2(lab.stock.vertexShader,lab.stock.fragmentShader.replace('2.62,3.08','2.62,3.09')),undefined);
});
test('the original non-indexed AEB emitter supplies all six actual lanes, roof and wall roles',()=>{
 const g=lab.owner.geometry;
 const prior={position:'a0b62e1f3174159bf55a23a65826bad1b9c16686e69de08694afea42c2af09f4',
 uv:'a794c5a3ee0a8c6b743a703f4d3aa8b48a3e9a4d00b7fe2e33a94b896e9fa573',
 color:'1da77a5f0b11772b76f26aaea5fc13df21f580530250348351ca67c985b01d77',
 topFlag:'46f457ee7e9fa016a3154fd62b4ef9d88489f66c4f8a40bcbbe699be44218c3a',
 facadeStyle:'486a8212c0d6860840d883981ca52daaad3bf3b2ab5be56cdc47ed9b42daba22',
 normal:'04a4b5906b1a83ec2aec67ae63d043e74f53e3fdb3fd49c79c9a1117adf368cd'};
 for(const [name,digest] of Object.entries(prior)){
  const a=g.attributes[name].array;
  assert.equal(hash(Buffer.from(a.buffer,a.byteOffset,a.byteLength)),digest,name+' differs from V1');
 }
 assert.equal(g.index,null);assert.equal(g.groups.length,0);
 assert.deepEqual(lab.probes.map(p=>[p.key,p.first,p.count]),[['house',0,42],['row-mass',42,66],['office-sized-block',108,30]]);
 for(const p of lab.probes){
  const a=g.attributes,t=a.topFlag.array.slice(p.first,p.first+p.count),n=a.normal.array.slice(p.first*3,(p.first+p.count)*3);
  assert.deepEqual([t.includes(0),t.includes(1)],[true,true]);
  assert.ok(Array.from(a.facadeStyle.array.slice(p.first,p.first+p.count)).every(x=>x===0));
  assert.ok(Array.from(n).every(Number.isFinite));
  const pi=p.first;
  assert.equal(a.uv.getY(pi),0);
  assert.ok(a.uv.getY(pi+1)>5);
  assert.ok(a.uv.getX(pi+2)>4);
  const worldX=a.position.getX(pi)+lab.owner.position.x,worldZ=a.position.getZ(pi)+lab.owner.position.z;
  assert.ok(Math.abs(a.position.getY(pi)-(grade(worldX,worldZ)-.6))<1e-6);
 }
});
test('all 4 original Chase optics are fixed; all centred, non-resampled crops contain full subjects',()=>{
 for(const [name,v] of Object.entries(views)){
  const {camera,crop,mpp}=fixedCamera(name),again=fixedCamera(name);
  assert.equal(camera.fov,FOV);assert.equal(camera.near,NEAR);assert.equal(camera.far,FAR);assert.equal(camera.aspect,W/H);
  assert.deepEqual(camera.matrixWorldInverse.toArray(),again.camera.matrixWorldInverse.toArray());
  assert.ok(mpp>=v.midMpp[0]&&mpp<=v.midMpp[1],name+' aim MPP');
  const footprints=screenFootprint(lab,camera);
  const support=screenEligible(lab,camera);assert.equal(support.length,28);
  for(const point of support.flat())assert.ok(point[0]>crop[0]&&point[0]<crop[2]&&point[1]>crop[1]&&point[1]<crop[3]);
  for(const {rect:r} of footprints){
   assert.ok(r[0]>crop[0]&&r[1]>crop[1]&&r[2]<crop[2]&&r[3]<crop[3],name+': '+r);
  }
  const widths=footprints.map(({rect:r})=>r[2]-r[0]);
  if(name==='near')assert.ok(widths[0]>90);
  if(name==='middle')assert.ok(widths.every(w=>w>=32&&w<=55),String(widths));
  if(name==='oblique')assert.ok(widths[0]>=32&&widths[0]<=55);
  if(name==='wide')assert.ok(widths.every(w=>w>4&&w<32));
 }
});
test('gain table is fixed, restore is genuine original, and arbitrary views/inputs are not legal',()=>{
 assert.deepEqual(arms.map(gainOf),[null,0,1,1,1,null]);
 for(const invalid of ['toString','__proto__','Near','1',0,null,{},undefined]){
  assert(!isArm(invalid));assert(!isView(invalid));
 }
 assert.equal(lab.scene.children.length,3);assert.equal(lab.owner.renderOrder,2);
});

const spans=lab.probes.map(p=>({start:p.first,end:p.first+p.count}));
const attempt=(g,roster=spans,dir=[0,-1])=>shellWallLane(g,roster,lab.owner.position.x,lab.owner.position.z,dir);
const stockGeometry=()=>{const g=lab.owner.geometry.clone();g.deleteAttribute('owShellLane');return g;};
test('exact one measured flat four-word lane; all roofs, six gable-cap and twelve tiny-return vertices excluded',()=>{
 const g=lab.owner.geometry,lane=g.attributes.owShellLane,original=stockGeometry();
 const entries=lab.roles.summary;
 assert.deepEqual(entries.map(({shape,accepted,primary})=>[shape,accepted,primary]),[[1,4,1],[2,6,3],[3,4,1]]);
 assert.equal(lane.count,138);assert.equal(lane.array.byteLength,2208);
 const computed=attempt(original);
 assert.deepEqual(computed.attribute.array,lane.array);
 assert.equal(new Set(entries[1].faces.filter(x=>x.focus).map(x=>x.phaseWord)).size,3);
 for(const {faces} of entries)
  for(const f of faces){
   const a=lane.array.slice(f.lo*4,f.lo*4+4);
   for(let i=1;i<6;i++)assert.deepEqual(lane.array.slice((f.lo+i)*4,(f.lo+i+1)*4),a);
   assert.equal(a[0],Math.fround(f.w));assert.equal(a[1],Math.fround(f.top));
   assert.ok(Number.isInteger(a[3])&&a[3]>=0&&a[3]<4194304);
  }
 const unnamed=Array.from({length:lane.count},(_,i)=>i).filter(i=>lane.getZ(i)===0);
 assert.equal(unnamed.length,54);
 for(const i of unnamed)assert.deepEqual([...lane.array.slice(i*4,i*4+4)],[0,0,0,0]);
 for(let i=0;i<lane.count;i++)if(g.attributes.topFlag.getX(i)===1)assert.equal(lane.getZ(i),0);
 assert.ok(lab.deny.array.every(x=>x===0));
 const generic=shellWallLane(original,spans,lab.owner.position.x,lab.owner.position.z);
 assert.ok(generic&&generic.summary.every(s=>s.primary===0));
});
test('special and structurally incompatible stock is not promoted',()=>{
 const original=stockGeometry();
 original.attributes.facadeStyle.setX(3,10); // representative authored/special style conflict, not a mapped subject
 const nonGeneric=attempt(original);
 assert.equal(nonGeneric.summary[0].accepted,0);
 assert.ok(nonGeneric.attribute.array.slice(0,42*4).every(x=>x===0));
 const old=stockGeometry();
 old.attributes.uv.setXY(2,9,9); // not a literal complete stock plane
 const broken=attempt(old);
 assert.ok(broken.attribute.array.slice(0,6*4).every(x=>x===0));
 assert.equal(attempt(stockGeometry(),[{start:0,end:42},{start:43,end:138}]),undefined);
 assert.equal(attempt(stockGeometry(),spans,[1,1]),undefined);
 const grouped=stockGeometry();grouped.addGroup(0,3);
 assert.equal(attempt(grouped),undefined);
});
