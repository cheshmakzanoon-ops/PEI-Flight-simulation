import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {egmontTower,exteriorTraining} from './tower.ts';
import {egmontMoldedStudy,egmontCorniceRings,EGMONT_CORNICE_SCOPE} from './molded-cornice.ts';
const exact='14853a50fc39c8fd7cdc6211ba14bf01290ad09a849ca459217738122f4faa84';
const oldTail='3c0436246c2b065a9cb3f856206fdcbbfd61e844fd13d7bb5d6e49ef71aac8ac';
const file=n=>readFileSync(new URL(n,import.meta.url));
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const sha=b=>createHash('sha256').update(b).digest('hex');
const src=egmontTower(),coat=egmontMoldedStudy();
const anchor=exteriorTraining.gallery-exteriorTraining.gradeDatum;
const wood=src.children.findIndex(o=>o.material.vertexColors&&o.material.map&&o.material.bumpMap);
const retain=coat.children[wood],base=src.children[wood],trim=coat.children.at(-1),g=trim.geometry;
const unique=verts=>new Set(verts.map(p=>p.join(':')));
const key=p=>p.join(':');
const arrays=o=>Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,a])=>[k,sha(bytes(a.array))]));
const tri=o=>o.geometry.index?.count/3||o.geometry.attributes.position.count/3;
const part=o=>Object.entries(o.geometry.attributes).map(([k,a])=>[k,a.itemSize,a.normalized,a.count]);
function pts(a,l=0,r=a.count){
 return Array.from({length:r-l},(_,i)=>[a.getX(l+i),a.getY(l+i),a.getZ(l+i)]);
}
function edges(positions){
 const found=new Map();
 for(let i=0;i<positions.length;i+=3){
  for(let j=0;j<3;j++){
   const a=positions[i+j],b=positions[i+(j+1)%3],f=key(a),s=key(b),k=[f,s].sort().join(' / ');
   const group=found.get(k)??[];group.push({a,b,f,s});found.set(k,group);
  }
 }
 return found;
}
const n=g.attributes.normal,xyz=g.attributes.position,points=pts(xyz);
const tape=edges(points),bound=[...tape.values()].filter(l=>l.length===1).map(l=>l[0]);
const box=o=>{const b=new T.Box3().setFromObject(o);return [b.min.toArray(),b.max.toArray()];};
const attributes=Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,sha(bytes(a.array))]));
test('immutable original Q649 factory, exact retired trim and byte-original every other geometry and material',()=>{
 assert.equal(sha(file('./tower.ts')),exact);
 assert.equal(src.children.length+1,coat.children.length);
 assert(wood>=0);
 for(const [i,o] of src.children.entries()){
  const p=coat.children[i];
  assert.deepEqual(p.position.toArray(),o.position.toArray());
  assert.deepEqual(p.quaternion.toArray(),o.quaternion.toArray());
  assert.deepEqual(p.scale.toArray(),o.scale.toArray());
  assert.equal(p.material.type,o.material.type);
  assert.equal(p.material.color.getHex(),o.material.color.getHex());assert.equal(p.material.roughness,o.material.roughness);
  for(const k of ['map','bumpMap'])if(o.material[k])assert.equal(
   sha(bytes(p.material[k].image.data)),sha(bytes(o.material[k].image.data)));
  if(i!==wood){
   assert.deepEqual(arrays(p),arrays(o));assert.deepEqual(part(p),part(o));
   assert.equal(p.geometry.index?sha(bytes(p.geometry.index.array)):null,o.geometry.index?sha(bytes(o.geometry.index.array)):null);
  }else for(const [k,a] of Object.entries(o.geometry.attributes)){
   assert.equal(p.geometry.attributes[k].count,87);
   assert.equal(sha(bytes(p.geometry.attributes[k].array)),sha(bytes(a.array.subarray(0,87*a.itemSize))));
  }
 }
 assert.equal(base.geometry.attributes.position.count,159);
 assert.equal(sha(bytes(base.geometry.attributes.position.array.subarray(87*3))),oldTail);
 assert.deepEqual(box(coat),box(src));
 assert.equal(coat.children.reduce((a,c)=>a+tri(c),0)-src.children.reduce((a,c)=>a+tri(c),0),104);
});
test('actual emitted mitered facets: stock footprint extrema, exact internal knots, outward normal and no expansion',()=>{
 const archive=pts(base.geometry.attributes.position,87);
 const stable=egmontCorniceRings,station=[[-.51,2],[-.23,2.33],[-.12,2.53],[0,2.58]]
  .map(([h,r])=>[Math.fround(anchor+h),Math.fround(r)]);
 const raw=points.slice(0,120*3);
 for(const [y] of station)assert.deepEqual(unique(raw.filter(p=>p[1]===y)),unique(archive.filter(p=>p[1]===y)));
 let maxExterior=-Infinity;
 for(const [x,y,z] of raw){
  const k=station.findIndex((a,i)=>i>0&&y<=a[0]);
  assert(k>0);
  const [h,r]=station[k-1],[j,s]=station[k];
  const limit=r+(s-r)*((y-h)/(j-h)),actual=Math.max(Math.abs(x),Math.abs(z));
  maxExterior=Math.max(maxExterior,actual-limit);
 }
 assert(maxExterior<1e-6);
 assert.equal(stable.length,16);assert(g.index===null);assert(!trim.material.map&&!trim.material.bumpMap&&!trim.material.transparent);
 assert(trim.material.depthWrite&&trim.material.depthTest);assert.equal(points.length,384);
 for(let i=0;i<points.length;i+=3){
  const [a,b,c]=points.slice(i,i+3).map(v=>new T.Vector3(...v));
  const f=b.clone().sub(a).cross(c.clone().sub(a));
  assert(f.length()>1e-4, 'no subpixel degenerate wedge in world model');
  const center=a.clone().add(b).add(c).multiplyScalar(1/3);
  const avg=new T.Vector3().fromBufferAttribute(n,i).add(new T.Vector3().fromBufferAttribute(n,i+1)).add(new T.Vector3().fromBufferAttribute(n,i+2));
  assert(avg.dot(f)>0, 'correct outward authored normal');
  if(i<360)assert(f.x*center.x+f.z*center.z>0);
  else assert(f.y>0&&f.x===0&&f.z===0);
 }
});
test('whole caps and red seats genuinely mate at 8 unchanged directed lips, no nonmanifold seams',()=>{
 const lo=Math.fround(anchor-.51),hi=Math.fround(anchor),stockEdges=new Map();
 for(const o of src.children.filter((_,i)=>i!==wood)){
  for(const [k,l] of edges(pts(o.geometry.attributes.position)).entries()){
   const e=stockEdges.get(k)??[];e.push(...l);stockEdges.set(k,e);
  }
 }
 assert.equal(bound.length,8);
 for(const l of tape.values()){
  assert(l.length<=2);
  if(l.length===2){assert.equal(l[0].f,l[1].s);assert.equal(l[0].s,l[1].f);}
 }
 for(const e of bound){
  const {a,b,f,s}=e;assert(a[1]===b[1]&&(a[1]===lo||a[1]===hi));
  const pair=stockEdges.get([f,s].sort().join(' / '));assert(pair);
  assert.equal(pair.filter(o=>o.f===s&&o.s===f).length,1);
 }
 assert.equal(bound.filter(e=>e.a[1]===lo).length,4);
 assert.equal(bound.filter(e=>e.a[1]===hi).length,4);
});
test('signed old owner/quiet route stays a deliberately unmounted geological and construction HOLD',()=>{
 const site=JSON.parse(file('./proof/siting-cpu.json'));
 assert(site.authority.artSHA===exact&&site.authority.archive.id==='q0230');
 assert.deepEqual(site.originalMesh.span,[17226,17283]);
 assert.equal(site.site.realSeatAndBearingQualified,false);
 assert(site.site.oldShape.distance<0);assert(site.site.simulated7p1mSeatSamples.cover[0]>30);
 assert(site.site.simulated7p1mSeatSamples.height[1]<6);assert(exteriorTraining.gradeDatum>8);
 assert.deepEqual(site.route.firstCrossings.map(r=>r.stockVertsInClip),[57,57,0]);
 assert.equal(site.route.firstCrossings.at(-1).stockSpanFullBoxInFrustum,false);
 assert.equal(site.oldCorniceAuthoredScope.tailPositionSHA,oldTail);
});
if(process.env.EGMONT_GEOMETRY_RECEIPT==='1'){
 console.log(JSON.stringify({scope:'Actual emitted model CPU, not driver visuals, placement or grade.',
  originalFactory:exact,retiredWhitePosition:oldTail,oldChildMeshes:src.children.length,newChildMeshes:coat.children.length,
  oldMeshTriangles:src.children.reduce((a,o)=>a+tri(o),0),newMeshTriangles:coat.children.reduce((a,o)=>a+tri(o),0),
  signedMeshBounds:box(src),actualJointBoundaryEdges:bound.length,adjacentClosedDirectedPairs:tape.size-bound.length,
  cornice:EGMONT_CORNICE_SCOPE,attributeSHA:attributes},null,2));
}
