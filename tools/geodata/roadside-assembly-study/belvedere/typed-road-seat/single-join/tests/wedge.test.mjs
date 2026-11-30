import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {Vector3} from 'three';
import {exact,capCross,wholePlan} from '../src/rational-clip.ts';
import {prepareBelvedereWedge,pins} from '../src/belvedere-wedge.ts';
const bytes=k=>read(new URL('../input/'+k,import.meta.url));
const src=()=>Object.fromEntries(Object.keys(pins).map(k=>[k,bytes(k)]));
const make=await prepareBelvedereWedge(src());
const r=make.report,f=r.after;
const u8=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const t32=(file,i)=>Array.from(new Float32Array(Uint8Array.from(bytes(file)).buffer).subarray(3*i,3*i+3));

test('signed original cap and source node, full authorized triangle, exact shared welded P/N/C/S',()=>{
 assert.equal(r.source.ordinal,796);assert.equal(r.source.sourceVertex,2);assert.equal(r.source.flags,11);
 assert.deepEqual(r.source.xz,[5281.266410589742,27244.470017239768]);
 assert(r.centerlineNodeToFrozenCapIntersectionM<.001);
 assert(r.centerlineNodeToBothF32CapMidpointsM.every(x=>x<.00007));
 assert.deepEqual(r.oldQuads,[12768,12774]);assert.deepEqual(r.floor.indices,[436,549,437]);
 assert.equal(r.floor.face,866);assert(f.roundedRadiiM.every(q=>q<4.8&&q>4.798));
 assert(r.floor.actualWedgeVertexSupport.every(q=>q.weights.every(x=>x>0)&&Math.abs(q.liftM-.062)<.000001));
 assert.equal(r.before.wedgeFaces,0);assert.equal(f.newWedgeFaces,1);
 assert.deepEqual(f.legacyRailNormalRowOrder,[37359,37353]);
 const raw=make.payload();
 for(let i=0;i<2;i++){
  const k=f.legacyRailNormalRowOrder[i];
  const fields={position:'position',normal:'normal',color:'color'};
  for(const [key,file]of Object.entries(fields))assert.deepEqual(Array.from(raw[key].subarray(3*(i+1),3*(i+2))),t32('combined-'+file+'.bin',k));
  assert.deepEqual([...raw.roadSurface.subarray(2*(i+1),2*(i+2))],[127,64]);
 }
 assert.deepEqual([...raw.roadSurface.subarray(0,2)],[0,64]);
 const [a,b,c]=f.xyz32Storage.map(v=>new Vector3(...v));
 assert(b.sub(a).cross(c.sub(a)).y>2.76);
 assert(f.previousPeerGradientError.every(x=>x<5e-7));
 assert(r.before.connections.every(q=>q.range.every(x=>Math.abs(x)<1e-6)));
});
test('whole raw road and fitted bank exact horizontal plan, one allowed stored seam sliver only',()=>{
 assert.deepEqual(f.idealOld,{faceCount:12420,boundsChecked:3,areaM2:0,intersections:[]});
 assert.deepEqual(f.idealFitted,{faceCount:12454,boundsChecked:5,areaM2:0,intersections:[]});
 assert.equal(f.storedOld.intersections[0].triangle,4257);
 assert.equal(f.storedFitted.intersections[0].triangle,4281);
 for(const a of [f.storedOld,f.storedFitted]){
  assert.equal(a.intersections.length,1);
  assert(a.areaM2>0&&a.areaM2<.000221);
  assert(Math.abs(a.areaM2-.000220842307595)<1e-12);
 }
 assert(Math.abs(f.idealPlanAreaM2-1.381635474665)<1e-10);
});
test('the one-draw optional detached package preserves every existing typed prefix and original winding',()=>{
 const q=make.combined(),w=make.standalone();
 assert.equal(q.getAttribute('position').count,37413);
 assert.equal(q.index.count,37365);
 assert.deepEqual(Object.keys(q.attributes).sort(),['color','normal','position','roadSurface']);
 assert(q.index.array instanceof Uint16Array);
 assert.deepEqual(Array.from(q.index.array.slice(-3)),[37410,37411,37412]);
 assert.deepEqual(u8(q.index.array).subarray(0,74724),bytes('combined-E.bin'));
 for(const k of ['position','normal','color','roadSurface']){
  const out=q.getAttribute(k).array,prior=bytes('combined-'+k+'.bin');
  assert.deepEqual(u8(out).subarray(0,prior.byteLength),prior);
  assert.deepEqual(out.slice(37410*(k==='roadSurface'?2:3)),w.getAttribute(k).array);
  assert.notEqual(out,w.getAttribute(k).array);
 }
 assert.equal(w.getAttribute('roadSurface').normalized,true);
 assert.equal(w.index.array.length,3);assert.deepEqual([...w.index.array],[0,1,2]);
 assert.deepEqual(make.model.elements.slice(12,15),[7500,0,27500]);
 w.dispose();q.dispose();
 q.getAttribute('position').array[0]=0;w.getAttribute('position').array[0]=0;
 assert.deepEqual(make.payload().position,Float32Array.from(f.xyz32Storage.flat()));
 assert.deepEqual(u8(make.combined().index.array).subarray(0,74724),bytes('combined-E.bin'));
});
test('changes to any signed host lane, ground owner, station or plan fail closed before any geometry',async()=>{
 const cases=['road-position.bin','16-16-pos.bin','16-16-idx.bin','combined-position.bin','combined-normal.bin','combined-roadSurface.bin','combined-color.bin',
  'combined-E.bin','nrn-796.bin','SEAT-WEDGE-PLAN.json','OCCUPANCY-INPUTS.json','DETACHED-ONE-DRAW-PLAN.json'];
 for(const f of cases){const a=src();a[f][a[f].length-1]^=1;await assert.rejects(prepareBelvedereWedge(a),/wrong exact signed/);}
 const a=src();delete a['16-16-idx.bin'];await assert.rejects(prepareBelvedereWedge(a),/incomplete exact road bank/);
 const b={...src(),crossingSlot:new Uint8Array(3)};await assert.rejects(prepareBelvedereWedge(b),/incomplete exact road bank/);
});
test('exact rational clip does not mistake shared edges for area or suppress real positive and inverted triangles',()=>{
 const a=[[0,0],[2,0],[0,2]].map(exact);
 const b=Float32Array.from([2,0,0,0,0,2,2,0,2,2,0,0,0,0,2,1.9999847412109375,0,1.9999847412109375,
  0,0,0,0,0,2,2,0,0]);
 const h=wholePlan(a,b);
 assert.deepEqual(h.intersections,[{triangle:2,areaM2:2}]);
 const sliver=wholePlan(a,Float32Array.from([2,0,0,0,0,2,.9999847412109375,0,.9999847412109375]));
 assert.equal(sliver.intersections.length,1);assert.equal(sliver.areaM2,2**-15);
 assert.throws(()=>capCross(exact([0,0]),exact([1,0]),exact([0,1]),exact([1,1])),/degenerate/);
 assert.throws(()=>capCross(exact([0,0]),exact([1,0]),exact([2,-1]),exact([2,1])),/both positive segments/);
});
