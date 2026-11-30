/** Independent 3D ray/edge and source comparison; no GL or browser. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {makeJoinedRoof,indexedTopology,depth,FRONT,TAN,GLASS_ROLE,VROLE} from './src/joined-roof.ts';
const sha=b=>createHash('sha256').update(b).digest('hex');
const bits=x=>Buffer.from(Float32Array.from(x).buffer);
const signature=(faces,lanes)=>sha(bits(faces.flatMap(f=>f.v.flatMap(v=>lanes.flatMap(k=>v[k])))));
const xx=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dp=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const madd=(a,b,k)=>a.map((x,i)=>x+b[i]*k);
function shoot(origin,dir,faces){
 const out=[];
 for(const f of faces){
  const [a,b,c]=f.v.map(v=>v.p),u=sub(b,a),v=sub(c,a),e=xx(dir,v),den=dp(e,u);
  if(Math.abs(den)<1e-9)continue;
  const s=sub(origin,a),l=dp(s,e)/den;if(l<-1e-9||l>1+1e-9)continue;
  const q=xx(s,u),j=dp(dir,q)/den;if(j<-1e-9||j+l>1+1e-9)continue;
  const t=dp(v,q)/den;if(t<=1e-10)continue;
  const p=madd(origin,dir,t);
  if(depth(p)>-.093&&depth(p)<.9)out.push({t,role:f.v[0].role,d:depth(p)});
 }
 return out.sort((a,b)=>a.t-b.t).filter((a,i,o)=>i===0||Math.abs(a.t-o[i-1].t)>2e-7);
}
// A two-sided edge alone doesn't exclude two closed fans meeting only at
// one point. For every exact Float32 vertex, the opposite edges must form
// one connected, degree-2 link cycle rather than a bow-tie.
function vertexLinks(faces){
 const ring=new Map();
 for(const f of faces){
  const a=f.v.map(v=>v.p.join(','));
  for(let i=0;i<3;i++){
   let m=ring.get(a[i]);if(!m){m=new Map();ring.set(a[i],m);}
   const x=a[(i+1)%3],y=a[(i+2)%3];
   for(const [p,q]of [[x,y],[y,x]]){const list=m.get(p)??[];list.push(q);m.set(p,list);}
  }
 }
 let valence=[Infinity,0];
 for(const m of ring.values()){
  assert(m.size>=3&&[...m.values()].every(l=>l.length===2&&l[0]!==l[1]));
  const q=[m.keys().next().value],seen=new Set(q);
  for(let i=0;i<q.length;i++)for(const b of m.get(q[i]))if(!seen.has(b)){q.push(b);seen.add(b);}
  assert.equal(seen.size,m.size,'multiple incident fans on one physical vertex');
  valence=[Math.min(valence[0],m.size),Math.max(valence[1],m.size)];
 }
 return {exactSingleCycleVertices:ring.size,valence};
}
export function validate(quality){
 const x=makeJoinedRoof(quality),repeat=makeJoinedRoof(quality);
 const lanes=['p','n','c','uv'];
 const oldCases=x.oldDormer.filter(f=>x.oldCaseParts.includes(f.part));
 const before=[...x.oldRoof,...oldCases],after=x.structural;
 const b=indexedTopology(before),a=indexedTopology(after);
 for(const h of [b,a]){
  assert.equal(h.openEdges.length,0);assert.equal(h.nonOpposedOrManifoldEdges.length,0);
  assert(h.signedVolumeM3>0);
 }
 assert.equal(b.connectedBodies,3);assert.equal(b.euler,6);
 assert.equal(a.connectedBodies,1);assert.equal(a.euler,2);
 const manifoldVertexLinks=vertexLinks(after);
 assert.equal(manifoldVertexLinks.exactSingleCycleVertices,a.vertexCount);
 assert(a.signedVolumeM3<b.signedVolumeM3&&a.signedVolumeM3>indexedTopology(x.oldRoof).signedVolumeM3);
 const full=indexedTopology(x.faces);assert(!full.nonOpposedOrManifoldEdges.length);
 const unchanged=x.faces.filter(f=>f.origin==='roof'),hip=unchanged.filter(f=>f.v[0].role===VROLE.hip);
 assert.equal(hip.length,6);assert(x.measuredHipPrefixRetained);
 assert.equal(signature(hip,lanes),signature(x.oldRoof.slice(0,6),lanes));
 assert.equal(signature(x.faces,lanes),signature(repeat.faces,lanes));
 for(const f of x.oldRoof)if(!x.removedOldFrontFaces.includes(f.original))assert(unchanged.includes(f));
 for(const f of x.faces.filter(f=>f.origin==='retessellated-front-band'))assert.equal(f.v[0].role,VROLE.bell);
 for(const f of x.faces.filter(f=>f.origin.startsWith('welded')))for(const v of f.v)assert(v.p[1]<-.07);
 assert(x.joins.every(v=>v.minimumOldSkinToFrontD>.078));
 assert(Math.abs(x.originalFrontPatchAreaM2-x.retainedFrontPatchAreaM2-x.cutChartAreaM2)<2e-6);
 assert(x.cutChartAreaM2>2.15&&x.cutChartAreaM2<2.22);
 const pane=oldCases.filter(f=>f.v[0].role===GLASS_ROLE);
 let rays=0,oldRoofObstructions=0,oldBlindCap=0,visibleAfter=0,exactFirst=0,minDepth=Infinity;
 for(const f of pane){
  // Native-free same literal target in the backed glass triangles. Oblique
  // pairs preserve target, so frame overlap is not hidden by aligned view.
  const p=[0,1,2].map(i=>f.v[0].p[i]*.53+f.v[1].p[i]*.29+f.v[2].p[i]*.18);
  assert(Math.abs(depth(p)-.630)<8e-7);
  for(const turn of [0,-.145,.145]){
   const E=madd(madd(madd(p,FRONT,1.28),TAN,turn),[0,1,0],.035);
   const z=sub(p,E),m=Math.hypot(...z),dir=z.map(x=>x/m);
   const o=shoot(E,dir,before),n=shoot(E,dir,after);
   if(o[0]?.role!==GLASS_ROLE)continue;
   rays++;
   assert.equal(n[0]?.role,GLASS_ROLE,'real glass blocked by joined roof, hole or back side');
   exactFirst+=Number(Math.abs(o[0].t-n[0].t)<1e-12);
   if(o.slice(1).some(h=>h.role===VROLE.bell))oldRoofObstructions++;
   if(o.slice(1).some(h=>h.role===VROLE.dormerBase&&Math.abs(h.d+.078)<3e-5))oldBlindCap++;
   assert(!n.slice(1).some(h=>h.role===VROLE.bell||h.role===VROLE.dormerBase));
   visibleAfter++;
   minDepth=Math.min(minDepth,.746-depth(p));
  }
 }
 assert(rays>=45&&oldRoofObstructions>=rays*.9&&oldBlindCap>=rays*.9);
 assert.equal(exactFirst,rays);
 assert(minDepth>.1159);
 const median=f=>[0,1,2].map(i=>f.v.reduce((s,v)=>s+v.p[i]/3,0));
 return {
  quality,originalTotalTriangles:x.oldOverlay.length,joinedTotalTriangles:x.faces.length,
  oldStructural:b,joinedStructural:a,manifoldVertexLinks,auxiliaryClosedBodies:full.connectedBodies-1,
  fullArtifactNonOpposedOrManifoldEdges:full.nonOpposedOrManifoldEdges.length,
  measuredSixTriangleLANES:signature(hip,lanes),
  joinedF32LANES:signature(x.faces,lanes),oldOverlayF32LANES:signature(x.oldOverlay,lanes),
  oldRoofProtectedFaces:unchanged.length,removedOldFrontFaces:x.removedOldFrontFaces,
  exactOldArchCaseBackAndSidesRetired:x.retiredOverlayTriangles,
  fullSignedChartHoleAreaM2:x.cutChartAreaM2,joins:x.joins,
  recessedPane:{minimumArchivedMouthToBackingDepthM:minDepth,
   sameLiteralGlazingRays:rays,exactFirstHitsRetained:exactFirst,withOldUnderlyingRoofLayer:oldRoofObstructions,
   withOldBlindBackCap:oldBlindCap,oldHiddenLayerRemovedInJoined:visibleAfter},
  panelCenters:x.oldDormer.filter(f=>f.v[0].role===GLASS_ROLE).slice(0,1).map(median),
  mountingOrAsBuilt:false
 };
}
if(import.meta.url===new URL(process.argv[1],'file://').href)console.log(JSON.stringify({
 method:'Deterministic Float32 weld, directed indexed topology, single incident fan per structural vertex, identical 6 sourced hip face bytes and CPU analytic first/oblique glass-layer rays. No GL or renderer work.',
 tiers:['near','mid'].map(validate)
},null,2));
