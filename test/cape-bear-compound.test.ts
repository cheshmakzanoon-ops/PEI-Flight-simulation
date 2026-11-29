import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {makeCapeBearLanternV2} from '../tools/art/cape-bear-study/cape-bear-lantern-v2.ts';
import {capeGroundSeal} from '../tools/qa/cape-bear-compound/ground-seal.ts';
import {PrivateCapeContactField} from '../tools/qa/cape-bear-compound/contact-field.ts';
import {Terrain} from '../src/sim/terrain.ts';

const load=(name:string)=>readFileSync(new URL('../tools/qa/cape-bear-compound/'+name,import.meta.url));
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const bins=load('cape-compound.json'),capsule=JSON.parse(bins.toString());

test('detached Cape compound keeps exact two source profiles and one subject',()=>{
 assert.equal(sha(bins),'4dc618b67ecc9a97ed1fdca8d946937b8ae8bf86cfd0da76f54a47850fb49bd4');
 const [a,b]=capsule.towerProfiles;
 assert.deepEqual([a.origin,b.origin],[[52945.04119782912,0,56726.501489361995],[52945.04119782914,0,56726.501489361995]]);
 for(const k of ['tile','ordinal','first','last','count'])assert.equal(a[k],b[k]);
 assert.equal(a.tile,'q1100');assert.equal(a.ordinal,447);assert.equal(a.first,25827);
 assert.equal(a.last,25869);assert.equal(a.count,29889);
 assert.deepEqual(Object.keys(a.pins).sort(),['color','facadeStyle','normal','position','topFlag','uv']);
 for(const key of Object.keys(a.pins)){
  assert.equal(a.pins[key].owner,b.pins[key].owner);
  if(key==='uv')assert.notEqual(a.pins[key].stock,b.pins[key].stock);
  else assert.equal(a.pins[key].stock,b.pins[key].stock);
 }
 const key=(p:number[])=>p[0]+':'+p[1];
 const sets=['owners','wanted','rootSeats'].map(k=>new Set<string>(capsule[k].map(key)));
 const [whole,shade,tree]=sets;
 assert.deepEqual(sets.map(s=>s.size),[245,113,82]);
 assert.ok([...shade].every(v=>whole.has(v)));
 assert.ok([...tree].every(v=>shade.has(v)));
});

test('detached Cape shade stream uses bounded U16 indices and finite exact record words',()=>{
 const p=gunzipSync(load('cape-shadow-packed.bin.gz')),N=capsule.packedVertices,D=capsule.triangleCount;
 assert.equal(sha(p),capsule.packedSHA256);
 assert.equal(N,9136);assert.equal(D,12503);assert.equal(p.length,N*28+3*D*2);
 for(let i=0;i<N*7;i++)assert.ok(Number.isFinite(p.readFloatLE(i*4)),'nonfinite packed attribute');
 const seen=new Set<number>();
 for(let i=N*28;i<p.length;i+=2){
  const index=p.readUInt16LE(i);assert.ok(index<N,'index escapes known vertex range');
  seen.add(index);
 }
 assert.equal(seen.size,N);
});

test('detached Cape mount deletes only four hidden cap triangles, leaving every other authored word',()=>{
 const input=gunzipSync(load('cape-seal.bin.gz'));
 assert.equal(sha(input),'9d32a3554a6d6e1920ea5283e748f57315086d95458d3e6c5ee41e2bb0049dd8');
 const scope=JSON.parse(input.toString()),model=makeCapeBearLanternV2();
 const stock=model.correctedGeometry,clone=capeGroundSeal(stock,scope);
 try{
  assert.throws(()=>capeGroundSeal(stock,{...scope,sides:scope.sides.slice(1)}));
  const flipped=structuredClone(scope);flipped.sides[0].reverse();
  assert.throws(()=>capeGroundSeal(stock,flipped));
  assert.deepEqual(clone.boundingBox!.max,stock.boundingBox!.max);
  assert.equal(clone.boundingBox!.min.y,-.19728130102157593);
  assert.equal(clone.groups.length,8);
  const channels=['position','uv','normal'];
  for(const [i,g]of stock.groups.entries()){
   const a=clone.groups[i];assert.equal(a.materialIndex,g.materialIndex);
   assert.equal(a.count,g.count+(i===2?108:0));
   for(const key of channels){
    const old=stock.getAttribute(key),next=clone.getAttribute(key),dim=old.itemSize;
    const omitted=i===2?12:0;
    const inherited=old.array.subarray(dim*(g.start+omitted),dim*(g.start+g.count));
    const retained=next.array.subarray(dim*a.start,dim*(a.start+g.count-omitted));
    assert.deepEqual(retained,inherited);
   }
  }
  assert.equal(stock.getAttribute('position').count,2824*3);
  assert.equal(clone.getAttribute('position').count,2860*3);
  assert.equal(model.mesh.geometry,stock);
 }finally{clone.dispose();model.dispose();}
});

test('Cape isolation records independently signed water, tree and shade scope plus a visible base',()=>{
 const r=JSON.parse(load('recorded-isolation.json').toString());
 assert.equal(r.referenceHead,'f74b1afbf9b9e0f51a5cd2cd899e9ae9af7e7555');
 const shore=r.ordinaryProtectedWaterAndOwners,base=r.optionalSceneryBase;
 assert.equal(shore.captures.length,2);assert.equal(base.captures.length,1);
 assert.deepEqual(shore.errors,[]);assert.deepEqual(shore.outsideRequests,[]);
 assert.deepEqual(base.errors,[]);assert.deepEqual(base.outsideRequests,[]);
 for(const f of [...shore.captures,...base.captures]){
  assert.ok(f.pinExact);assert.equal(f.pins.length,25);assert.equal(f.glError,0);
  assert.equal(f.pose.mode,'flight');assert.equal(f.pose.alive,'flying');
  assert.ok(f.score.exactRestore&&f.score.alphaIdentical&&f.score.towerPixelsRGBOver5>=250);
  assert.equal(f.score.crownExteriorRGB,0);assert.equal(f.score.shadeExteriorRGB,0);
  assert.ok(f.score.visibleRootSupportPixels>0&&f.score.visibleShadeSupportPixels>0);
 }
 for(const f of shore.captures){
  assert.equal(f.pose.view,'Chase');assert.ok(f.score.alwaysFullyWaterOrCurtainPixels>200000);
  assert.equal(f.score.changedKnownFullWaterRGB,0);
 }
 const close=base.captures[0];
 assert.equal(close.pose.view,'Scenery');assert.equal(close.score.sealOnlyPixels,44);
 assert.ok(close.score.towerPixelsRGBOver5>3500);
});

test('matched Float32 Cape contact preserves stock wet and carrier seams',()=>{
 const raw=(p:string)=>readFileSync(new URL('../'+p,import.meta.url));
 const spec=JSON.parse(raw('public/world/terrain.json').toString());
 const atlas=gunzipSync(raw('public/world/'+spec.file));
 assert.equal(sha(atlas),spec.sha256);
 const buf=(u:Buffer)=>u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength) as ArrayBuffer;
 const terrain=new Terrain(spec,new Int16Array(buf(atlas)));
 const artifact='tools/art/cape-bear-study/';
 const grade=gunzipSync(raw(artifact+'cape-aligned-solver-r2.gz'));
 const mask=raw(artifact+'cape-contact-master-weights.bin');
 assert.equal(sha(grade),'0e8204fc1d4708a5e647702bd43dbdceafeea287a11dab576d43002370a70c1b');
 assert.equal(sha(mask),'c1b4cfadcb2c88c364c3726562c2627f0e903794a4b9747aba2a040b1c72a086');
 const baseline=(x:number,z:number)=>terrain.atlasElevation(x,z);
 const field=new PrivateCapeContactField(terrain,buf(grade),buf(mask),baseline);
 const {x0,x1,z0,z1}=field.grid;
 for(let k=0;k<=128;k++){
  const t=k/128;
  for(const [x,z]of [[x0+(x1-x0)*t,z0],[x0+(x1-x0)*t,z1],[x0,z0+(z1-z0)*t],[x1,z0+(z1-z0)*t]]){
   const old=terrain.contactHeight(x,z,true);
   assert.equal(field.height(x,z,old,true,false),old);
  }
 }
 const [x,z]=[56969.05147606667,55172.691860650775];
 const old=terrain.contactHeight(x,z,true);
 assert.ok(Math.abs(field.height(x,z,old,true,false)-9.9437720)<1e-6);
 assert.equal(field.height(x,z,old,true,true),old);
 assert.equal(field.height(x,z,-.055,false,false),-.055);
 const bad=Buffer.from(mask);bad.writeUInt16LE(0,0);
 assert.throws(()=>new PrivateCapeContactField(terrain,buf(grade),buf(bad),baseline));
 const r=JSON.parse(load('recorded-contact.json').toString());
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.outsideRequests,[]);
 const p=r.outcome;
 assert.ok(p.canRestore&&p.sameActualPlane&&p.equalOrdinary180&&p.restoredLowExactly);
 assert.deepEqual(p.deliberateLowProbe,['flying','stopped','flying']);
 assert.equal(p.checkedWet,153);assert.equal(p.checkedEdges,264);
 assert.equal(p.maxWet,0);assert.equal(p.maxEdge,0);
});
