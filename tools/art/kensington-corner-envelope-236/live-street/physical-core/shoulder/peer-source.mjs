/** Exact V9 served source only, before native sorting: conservative plan box exclusions. */
import {readFileSync as read}from'node:fs';import{createHash}from'node:crypto';
import{gunzipSync}from'node:zlib';import{pathToFileURL}from'node:url';import assert from'node:assert/strict';
const C=process.argv[2],R=read(process.argv[3]),H=x=>createHash('sha256').update(x).digest('hex');
const fit=JSON.parse(read('FIT.json')),r=JSON.parse(R);assert.equal(H(R),fit.v9);
const w=await import(pathToFileURL(C+'/src/render/sidewalks.ts'));
const p=await import(pathToFileURL(C+'/src/render/parking-surfaces.ts'));
const a=await import(pathToFileURL(C+'/src/render/sidewalks.generated.ts'));
const g=await import(pathToFileURL(C+'/src/render/parking-surfaces.generated.ts'));
function bytes(n) {
 const x=read(C+'/public/'+n),h=r.served[n];assert.equal(H(x),h);
 return {sha256:h,raw:Uint8Array.from(gunzipSync(x)).buffer};
}
const ox=fit.geometryTransform.historicalOrigin,rot=fit.geometryTransform.basis;
const chart=(a,b)=>[rot[0][0]*(a-ox[0])+rot[2][0]*(b-ox[2]), rot[0][2]*(a-ox[0])+rot[2][2]*(b-ox[2])];
const bounds=a=>a.reduce((v,p)=>[Math.min(v[0],p[0]),Math.min(v[1],p[1]),Math.max(v[2],p[0]),Math.max(v[3],p[1])],
 [Infinity,Infinity,-Infinity,-Infinity]);
const h=bounds(fit.pieces.filter(x=>x.sign).flatMap(x=>x.rings.flat()));
const gap=(v,r)=>Math.hypot(Math.max(v[0]-r[2],r[0]-v[2],0),Math.max(v[1]-r[3],r[1]-v[3],0));
const sides=bytes('world/'+a.SIDEWALKS.asset),park=bytes('world/'+g.MAPPED_PARKING.asset);
let ds=Infinity,dp=Infinity,sc=0,pc=0;
for(const t of w.decodeSidewalks(sides.raw))for(const path of t.paths){
 const cuts=w.walkSections(path);
 for(let j=1;j<cuts.length;j++){
  const b=bounds([...cuts[j-1],...cuts[j]].map(p=>chart(p.x,p.z)));
  ds=Math.min(ds,gap(h,b));sc++;
 }
}
for(const t of p.decodeParkingSurfaces(park.raw))for(const lot of t.lots){
 for(const x of [lot[1],lot[2]])for(const y of x){
  const b=bounds(y.flatMap(r=>r.map(q=>chart(t.ox+q[0]*.001,t.oz+q[1]*.001))));
  dp=Math.min(dp,gap(h,b));pc++;
 }
}
console.log(JSON.stringify({scope:'Conservative plan boxes, decoded by original source routines, not proof of current native enrollment. No simulated traffic, canopy or collision changes.',
 fullCandidateChartBox:h,sidewalks:{source:sides.sha256,segments:sc,clearanceAtLeastM:ds},parking:{source:park.sha256,polygons:pc,clearanceAtLeastM:dp},
 pass:Math.min(ds,dp)>.04},null,2));
