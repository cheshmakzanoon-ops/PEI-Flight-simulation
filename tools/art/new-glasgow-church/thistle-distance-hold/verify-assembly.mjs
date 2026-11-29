/** Exact originally emitted words, surface closure and seated overlap of the fixed far mesh. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {passesFacets} from './facet-predicates.mjs';
import {makeChurchForged} from './church-source/forged-tower/forged-finial.ts';
import {connectedForging} from './church-source/forged-tower/connected-stock.mjs';
import {makeChurchFlightSilhouette,ATTACHED_SOURCE_PREFIX} from './src/flight-silhouette.ts';
import packet from './src/flight-silhouette.generated.json' with {type:'json'};
const H=b=>createHash('sha256').update(b).digest('hex');
const bytes=(a,start=0,count=a.count)=>new Uint8Array(a.array.buffer,a.array.byteOffset+start*a.itemSize*4,count*a.itemSize*4);
const high=makeChurchForged(),N=makeChurchFlightSilhouette(),L=makeChurchFlightSilhouette();
const p=N.geometry.getAttribute('position'),n=N.geometry.getAttribute('normal'),role=N.geometry.getAttribute('churchRole');
assert.equal(N.retained,15072);assert.equal(N.added,2148);assert.equal(N.unchangedPrefix,15552);assert.equal(p.count,17220);
assert.equal(N.geometry.index,null);assert.equal(N.geometry.groups.length,0);
assert.equal(N.geometry.drawRange.count,Infinity);assert.equal(N.geometry.drawRange.start,0);
assert.deepEqual(N.geometry.boundingBox,high.geometry.boundingBox);
assert.equal(N.mesh.children.length,0);N.mesh.updateMatrixWorld(true);high.mesh.updateMatrixWorld(true);
assert.deepEqual(N.mesh.matrixWorld,high.mesh.matrixWorld);
assert.equal(N.material.side,T.FrontSide);assert.equal(N.material.transparent,false);
assert.equal(N.material.depthWrite,true);assert.equal(N.material.depthTest,true);assert.equal(N.material.alphaToCoverage,false);
assert.equal(N.material.vertexShader,high.material.vertexShader);assert.equal(N.material.fragmentShader,high.material.fragmentShader);
assert.deepEqual(N.material.uniforms,high.material.uniforms);
const lanes=['position','normal','uv','churchRole'];
const outputHashes={};
for(const k of lanes){
 const a=N.geometry.getAttribute(k), h=high.geometry.getAttribute(k), l=L.geometry.getAttribute(k);
 assert.equal(a.count,p.count);assert.equal(a.normalized,false);
 assert.deepEqual(bytes(a,0,ATTACHED_SOURCE_PREFIX),bytes(h,0,ATTACHED_SOURCE_PREFIX));
 assert.equal(H(bytes(a,0,15072)),packet.bodyAttributeSha256[k]);
 assert.equal(H(bytes(a,15072,480)),packet.retainedSocketAndShaftAttributeSha256[k]);
 assert.deepEqual(bytes(a),bytes(l));
 outputHashes[k]=H(bytes(a));
}
const pv=(B,i)=>new T.Vector3().fromBufferAttribute(B,i);
const M=high.geometry.getAttribute('position'),old=new Set(Array.from({length:high.added},(_,i)=>pv(M,high.retained+i).toArray().join(',')));
const actual=new Set(Array.from({length:p.count-N.retained},(_,i)=>pv(p,N.retained+i).toArray().join(',')));
assert([...actual].every(s=>old.has(s)));
const anchors=[[-2.0336294174194336,11.513691902160645,-11.996139526367188],[-1.4631446599960327,11.512741088867188,-11.996139526367188]];
assert(anchors.every(v=>actual.has(v.join(','))));
const table=[];let cursor=N.retained;const exactFacePart=[];const oldSolidVolumes=[];

for(const [name,count]of Object.entries(N.parts)){
 const group=[];
 for(let d=0;d<count;d++){
  const i=cursor+3*d,V=[0,1,2].map(j=>pv(p,i+j)),f=new T.Triangle(...V),za=f.getNormal(new T.Vector3());
  assert(f.getArea()>1e-11,name);
  for(let j=0;j<3;j++){
   assert(za.dot(pv(n,i+j))>.999997);
   assert.equal(role.getX(i+j),i<ATTACHED_SOURCE_PREFIX?7.25:7);
   assert(Number.isFinite(za.y));
  }
  const b=new T.Box3().setFromPoints(V);
  group.push({V,f,b,index:d});
 }
 cursor+=count*3;
 const uniqueFaces=new Set(),edges=new Map();
 for(const {V}of group){
  const ids=V.map(v=>v.toArray().join(',')),S=[...ids].sort().join('|');
  assert.equal(new Set(ids).size,3);assert(!uniqueFaces.has(S));uniqueFaces.add(S);
  for(let j=0;j<3;j++){
   const [a,b]=[ids[j],ids[(j+1)%3]],K=a<b?a+'|'+b:b+'|'+a;
   const q=edges.get(K)||[0,0];q[+(a<b)]++;edges.set(K,q);
  }
 }
 for(const [e,s]of edges)assert.deepEqual(s,[1,1],name+': '+e);
 let vol=0;
 const O=group[0].V[0];
 for(const {V}of group){const [a,b,c]=V.map(v=>v.clone().sub(O));vol+=a.dot(b.cross(c))/6; }
 assert(vol>1e-10,name);
 const dst=new T.Vector3(),seg=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray();
 let strictPairs=0;
 const tol=2e-8;
 for(const q of group)for(const k of group){
  if(k.index<=q.index||!q.b.intersectsBox(k.b))continue;
  // Shared vertices cannot hide a proper traversal elsewhere; endpoints fail the test below.
  for(const [a,b]of [[q,k],[k,q]])for(let j=0;j<3;j++){
   const p=a.V[j],w=a.V[(j+1)%3];seg.subVectors(w,p);const len=seg.length();ray.set(p,seg.divideScalar(len));
   if(!ray.intersectTriangle(...b.V,false,hit))continue;
   const t=p.distanceTo(hit);if(t<tol||len-t<tol)continue;
   const br=b.f.getBarycoord(hit,dst);if(Math.min(br.x,br.y,br.z)<=1e-5)continue;
   strictPairs++;
  }
 }
 assert.equal(strictPairs,0,name+' has proper local crossings');
 assert(passesFacets(group.flatMap(x=>x.V).map(v=>v.toArray()),group.map((_,i)=>[3*i,3*i+1,3*i+2])),name+' has near-coplanar area overlap or strict intersection');
 table.push({name,count,edgeCount:edges.size,volumeLocal:vol,strictNonAdjacentCrossingCount: strictPairs});
 exactFacePart.push(group);
}
assert.equal(cursor,p.count);assert.equal(table.length,9);
const oldApex= pv(M,M.count-3);
assert.equal(oldApex.y,packet.exactBounds[1][1]);
const rayTop=new T.Ray(oldApex.clone().add(new T.Vector3(0,.1,0)),new T.Vector3(0,-1,0));
const roofHits=exactFacePart.at(-1).map(f=>rayTop.intersectTriangle(...f.V,false,new T.Vector3())).filter(Boolean).sort((a,b)=>b.y-a.y);
assert(roofHits.length>0&&Math.abs(roofHits[0].y-oldApex.y)<1e-13);
const check=connectedForging(N.geometry,N.retained);assert.deepEqual(check,{components:9,reached:9,isolated:[]});
function sphereAt(Q,part){
 let total=0,min=Infinity;const w=new T.Vector3();
 for(const {V,f}of part){
  min=Math.min(min,f.closestPointToPoint(Q,w).distanceTo(Q));
  const [a,b,c]=V.map(p=>p.clone().sub(Q));
  const L=a.length(),M=b.length(),P=c.length();
  const d=L*M*P + a.dot(b)*P + a.dot(c)*M + b.dot(c)*L;
  total+=2*Math.atan2(a.dot(b.clone().cross(c)),d);
 }
 return Math.abs(total) > 12 ? min : 0;
}
const contact=[];
for(const [name,start,end,child,parent,section]of [
 ['socket ↔ borne shaft',[-1.75,11.25,-12],[-1.75,11.265,-12],1,0,null],
 ...packet.parts.map((s,i)=>[s.name,s.seatFrom,s.seatTo,i+2,1,s])
]){
 let best=0,jj,b;
 const f=section?[...Array.from({length:64},(_,i)=>(i+1)/2048),...Array.from({length:30},(_,i)=>(i+1)/31)]:Array.from({length:30},(_,i)=>(i+1)/31);
 const ring=(layer,k)=>new T.Vector3().fromArray(section.positions,(layer*section.corners.length+k)*3);
 const old=new T.Vector3(...start),next=new T.Vector3(...end);
 for(const [station,s]of f.entries()){
  const centre=old.clone().lerp(next,s);
  const sample=[[centre,-1,0]];
  if(section)for(let k=0;k<section.corners.length;k++)for(const r of [.17,.33,.55,.76])
   sample.push([centre.clone().lerp(ring(0,k).lerp(ring(1,k),s),r),k,r]);
  for(const [G,corner,radial]of sample){
   const R=sphereAt(G,exactFacePart[child]);
   if(R<=best)continue;
   const r=Math.min(R,sphereAt(G,exactFacePart[parent]));
   if(r>best){best=r;jj=[station,s,corner,radial];b=G.toArray();}
  }
 }
 assert(best>0.00001,name+' lacks a strictly interior positive ball on common stem');
 contact.push({name,interiorStation:jj,mutualSupportedBallRadiusLocalM:best,witness:b});
}
const oldCast=N.mesh.material.vertexShader.length===high.mesh.material.vertexShader.length;
console.log(JSON.stringify({scope:'Solved detached F32 surfaces, no pixel or viewer claims',oldCloseUnchanged:true,opaqueChurchDrawsWhenMountedAlone:1,wholeOriginalAndTimberSeatPrefixWords:ATTACHED_SOURCE_PREFIX,ornamentOld:N.retained/3===5024?12080:null,ornamentFar:N.added/3,totalFar:p.count/3,geometryLaneBytes:lanes.reduce((m,k)=>m+bytes(N.geometry.getAttribute(k)).byteLength,0),wholeBounds:N.geometry.boundingBox,
 originalOrnamentBounds:packet.exactBounds,originalExtremeWidthVertexAnchors:anchors,continuousOldApexCentreAtExactOriginalY:oldApex.toArray(),retainedOriginalAttributeWordsExact:true,allPositionsLiteralOriginalDonors:true,
 originalShadersMatched:oldCast,outputHashes,closedPartTable:table,seatOverlapProof:contact,connectedComponentGraph:check},null,2));
high.dispose();N.dispose();L.dispose();
