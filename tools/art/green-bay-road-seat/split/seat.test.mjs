import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferAttribute} from 'three';
import {fileURLToPath} from 'node:url';
import {bring,sha} from './replay.mjs';
import {cutGreenBay,rules,stageGreenBay} from '../model/seat.ts';
import {greenBaySplit,transport} from './split.ts';
const stock=process.env.PEI_STOCK_REPLAY??fileURLToPath(new URL('../stock/',import.meta.url));
const build=()=>bring(stock);
const wordBytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const hash=a=>sha(wordBytes(a));
test('emits only 78 tagged triangles, preserving 94 real shared joins and two full rails',()=>{
 const {g,span,floor}=build(),p=cutGreenBay(g,span,floor);
 assert.equal(p.pieces.length,78);assert.equal(p.parents.length,14);
 assert.equal(p.joined,94);assert.equal(p.unpaired,46);
 assert.deepEqual(p.terminals,[[0,0],[13,2]]);
 const d=p.diagnostic;
 assert(d.minOldGap>.03936&&d.maxOldGap>1&&d.maxOldGap<1.01);
 assert(d.minClearance>rules.minClearance&&d.minClearance<rules.height);
 assert(d.maxFullDeviation<=rules.tolerance&&d.xzIntrusion<=rules.xzTolerance);
 assert(d.minYDiff>=-rules.maxVertical&&d.maxYDiff<=rules.maxVertical);
 assert.equal(d.sharedY,0);assert.equal(d.positiveOverlap,0);
});
test('old source flat normal, colour, signed kinds and packed type stay authoritative',()=>{
 const {g,span,floor}=build(),s=cutGreenBay(g,span,floor);
 for(const q of s.pieces)for(const v of q.vertices){
  const orig=s.parents[q.old][0];
  assert.deepEqual(v.normal,orig.normal);assert.deepEqual(v.color,orig.color);assert.equal(v.kind,orig.kind);
  assert(v.edge<=1&&v.edge>=-1);
 }
 assert(g.attributes.roadSurface.array instanceof Int8Array);
 assert.equal(g.attributes.roadSurface.normalized,true);
});
test('one-draw ABI comparator is only mathematical SNORM and zero seat outside signed span',()=>{
 const {g,span,floor}=build(),p=cutGreenBay(g,span,floor),a=stageGreenBay(g,span,p.pieces,'abi-only');
 for(const n of ['position','normal','color'])assert.equal(hash(a.attributes[n].array),hash(g.attributes[n].array));
 assert.equal(hash(a.attributes.roadSurface.array),hash(Float32Array.from(g.attributes.roadSurface.array,i=>Math.fround(Math.max(-1,i/127)))));
 assert.equal(a.attributes.roadSurface.normalized,false);
 assert(g.attributes.roadSurface.array instanceof Int8Array);
});
test('two-draw study does not convert any peer lane, tracks suffix original ordinals and keeps exact sort sphere',()=>{
 const {g,span,floor}=build(),p=cutGreenBay(g,span,floor),a=greenBaySplit(g,span,p.pieces,'seat');
 const rs=a.peer.attributes.roadSurface,p0=g.attributes.roadSurface;
 assert(rs.array instanceof Int8Array&&rs.normalized&&rs.count===5358);
 assert(a.peer.boundingSphere.center.equals(g.boundingSphere.center));
 assert.equal(a.peer.boundingSphere.radius,g.boundingSphere.radius);
 assert(a.subject.boundingSphere.radius<101);
 assert.equal(a.originalOrdinal(span.start-1),span.start-1);
 assert.equal(a.originalOrdinal(span.start),span.end);
 assert.equal(a.originalOrdinal(rs.count-1),p0.count-1);
 assert.throws(()=>a.originalOrdinal(rs.count),/Non-peer slot/);
 assert.equal(hash(rs.array.slice(0,span.start*2)),hash(p0.array.slice(0,span.start*2)));
 assert.equal(hash(rs.array.slice(span.start*2)),hash(p0.array.slice(span.end*2)));
 assert.equal(a.subject.attributes.roadSurface.count,234);
 assert(a.subject.attributes.roadSurface.array instanceof Float32Array);
 a.dispose();
});
test('two-draw neutral keeps geometry count and identical all defined non-position lanes',()=>{
 const {g,span,floor}=build(),p=cutGreenBay(g,span,floor);
 const o=greenBaySplit(g,span,p.pieces,'stock-split'),n=greenBaySplit(g,span,p.pieces,'recut-neutral'),
  s=greenBaySplit(g,span,p.pieces,'seat');
 assert.equal(o.subject.attributes.position.count,42);
 assert(o.subject.attributes.roadSurface.array instanceof Int8Array);
 assert.equal(hash(o.subject.attributes.roadSurface.array),hash(g.attributes.roadSurface.array.slice(span.start*2,span.end*2)));
 for(const k of ['normal','color','roadSurface']){
  assert.equal(hash(n.subject.attributes[k].array),hash(s.subject.attributes[k].array));
  assert.equal(hash(o.peer.attributes[k].array),hash(s.peer.attributes[k].array));
 }
 let count=0;
 for(let i=0;i<n.subject.attributes.position.count;i++){
  const a=n.subject.attributes.position,b=s.subject.attributes.position;
  assert.equal(a.getX(i),b.getX(i));assert.equal(a.getZ(i),b.getZ(i));
  if(a.getY(i)!==b.getY(i))count++;
 }
 assert(count>220 && count<234);
});
test('out-of-range, duplicate deck, missing floor, raised floor and altered paint refuse all geometry',()=>{
 const {g,span,floor}=build();
 assert.throws(()=>cutGreenBay(g,{start:span.start+6,end:span.end+6},floor),/owner range/);
 assert.throws(()=>cutGreenBay(g,span,[floor[0],...floor]),/owner range/);
 assert.throws(()=>cutGreenBay(g,span,[floor[0]]),/replacement/);
 const offset=floor.map(t=>({...t,xyz:t.xyz.map(a=>[a[0],a[1]+2,a[2]])}));
 assert.throws(()=>cutGreenBay(g,span,offset),/grade or paint exceeded/);
 g.attributes.roadSurface.array[span.start*2+1]=16;
 assert.throws(()=>cutGreenBay(g,span,floor),/paving role/);
});
test('foreign material geometry ABI refuses old interleaving, sphere, groups and normalized input alone',()=>{
 const {g,span,floor}=build(),p=cutGreenBay(g,span,floor);
 const shadow=g.clone();shadow.boundingSphere.center.y+=.001;
 assert.throws(()=>greenBaySplit(shadow,span,p.pieces,'seat'),/sort sphere/);
 const grouped=g.clone();grouped.addGroup(0,42,0);
 assert.throws(()=>greenBaySplit(grouped,span,p.pieces,'seat'),/owner/);
 const normalized=g.clone();normalized.setAttribute('roadSurface',new BufferAttribute(
  Float32Array.from(g.attributes.roadSurface.array),2,true));
 assert.throws(()=>cutGreenBay(normalized,span,floor),/invalid old roadSurface/);
 assert.throws(()=>greenBaySplit(normalized,span,p.pieces,'seat'),/intact stock roadSurface/);
 assert.equal(transport.sourceCount,5400);
});
test('all modes leave original object and attached old attribute versions/array pointers untouched',()=>{
 const {g,span,floor}=build(),p=cutGreenBay(g,span,floor);
 const snap=Object.entries(g.attributes).map(([name,a])=>({name,a,storage:a.array,version:a.version,hash:hash(a.array)}));
 for(const mode of ['stock-split','recut-neutral','seat'])greenBaySplit(g,span,p.pieces,mode).dispose();
 for(const row of snap){
  const a=g.attributes[row.name];
  assert.equal(a,row.a);assert.equal(a.array,row.storage);assert.equal(a.version,row.version);assert.equal(hash(a.array),row.hash);
 }
});
