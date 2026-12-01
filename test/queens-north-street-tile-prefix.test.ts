import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {BufferAttribute,BufferGeometry,BufferGeometry as Geometry} from 'three';
import {prepareStreetTilePrefix} from '../src/render/queens-north-street/street-tile-prefix.ts';
const H=a=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const f=(n,s=1)=>new BufferAttribute(Float32Array.from(n),s), b=n=>new BufferAttribute(Uint8Array.from(n),1);
function sample(){
 const g=new BufferGeometry();
 g.setAttribute('position',f([0,0,0, 8,0,0, 4,8,0, 0,0,8, 8,0,8, 4,8,8],3));
 g.setAttribute('topFlag',f([0,0,0, 1,1,1]));
 g.setAttribute('facadeStyle',b([0,0,0, 84,84,84]));
 g.computeBoundingBox();g.computeBoundingSphere();
 const t={position:f([2,2,.20, 4,2,.20, 3,4,.20],3),topFlag:f([0,0,0]),facadeStyle:b([1,1,1])};
 const pinFor=(a)=>Object.fromEntries(Object.entries(a).map(([k,v])=>[k,{type:v.array.constructor.name,size:v.itemSize,sha:H(v.array)}]));
 const p={rows:6,appendedRows:3,before:pinFor(g.attributes),tail:pinFor(t),affectedFaces:[{begin:0,end:3}]};
 return {g,t,p,s:new AbortController(),pinFor};
}
test('authored house pans add only their exact prepared suffix to one old tile, cap and bounds never mutate',async()=>{
 const {g,t,p,s}=sample();const got=await prepareStreetTilePrefix(g,t,p,s.signal);
 assert(got?.geometry instanceof Geometry);assert.notEqual(got.geometry,g);assert(got.sourceCurrent());
 for(const [name,b] of Object.entries(p.before)){
  const a=got.geometry.getAttribute(name);const words=a.array.slice(0,p.rows*b.size);
  assert.equal(a.count,9);assert.equal(H(words),b.sha);assert.equal(H(a.array.slice(p.rows*b.size)),p.tail[name].sha);
 }
 assert.deepEqual(got.geometry.boundingBox,g.boundingBox);
 assert.deepEqual(got.geometry.boundingSphere,g.boundingSphere);
 assert.equal(g.index,null);assert.equal(g.getAttribute('topFlag').count,6);
 g.getAttribute('position').needsUpdate=true;assert.equal(got.sourceCurrent(),false);
});
test('unauthenticated, roof-bearing, overshooting, shared or canceled operations leave the original alone',async()=>{
 for(const fail of ['cap','appendRoof','outside','changed','interleaved','aborted','size']){
  const {g,t,p,s,pinFor}=sample();
  if(fail==='cap')p.affectedFaces=[{begin:3,end:6}];
  if(fail==='appendRoof')t.topFlag.setX(0,1);
  if(fail==='outside')t.position.setX(0,9);
  if(fail==='changed')g.getAttribute('position').setY(0,1);
  if(fail==='interleaved')g.setAttribute('facadeStyle',new BufferAttribute(new Uint8Array(new SharedArrayBuffer(6)),1));
  if(fail==='aborted')s.abort();
  if(fail==='size')p.appendedRows=50001;
  p.tail=pinFor(t);
  assert.equal(await prepareStreetTilePrefix(g,t,p,s.signal),undefined,fail);
  assert.equal(g.getAttribute('position').count,6);
 }
});
