/** CPU-only same binary, actual published stock eyes and adopted preview source. No graphics. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {Terrain,OCEAN_Y} from '../src/sim/terrain.ts';
import {Cover} from '../src/sim/cover.ts';
import {project} from '../src/sim/geo.ts';
import {loadHarbourCover} from '../src/sim/harbour-cover.ts';
import {loadMontagueFoundation,supportedMontagueFoundation} from '../src/sim/montague-foundation.ts';
import {MONTAGUE_FOUNDATION as F} from '../src/sim/montague-foundation.generated.ts';
import {coastSegments} from '../src/sim/shoreline.ts';
import {strictArc} from '../src/sim/strict-shore-arc.ts';
import {montagueShoreReview} from '../src/render/montague-shore.ts';
import {APPROACH_START,APPROACH_STOP,BRIDGE_STOP,montagueSection,measuredDeck} from '../src/sim/montague-bridge.ts';
const sha=x=>createHash('sha256').update(x).digest('hex');
const file=x=>readFileSync(new URL('../public/world/'+x,import.meta.url));
const digest=(b,expected)=>{assert.equal(sha(b),expected);return b};
const cManifest=JSON.parse(file('cover.json')),tManifest=JSON.parse(file('terrain.json'));
const cap=JSON.parse(readFileSync(new URL('poses.json',import.meta.url)));
assert.deepEqual(cap.cameras.map(c=>c.token.window),[[319,327],[376,384]]);
const fetcher=async f=>new Response(file(String(f)));
const [harbour,m]=await Promise.all([loadHarbourCover('',fetcher),loadMontagueFoundation('',fetcher)]);
assert(harbour&&m&&supportedMontagueFoundation(cManifest.compressedSha256,tManifest.sha256,F.pinCoverDecodedSha256));
const terrainWire=digest(file(tManifest.file),'02f3aa212664f267b013f476762940c5ffc0a4af74a5bbf7267e812ae4f3ffa4'),h=digest(gunzipSync(terrainWire),F.pinTerrainSha256);
const bytes=digest(gunzipSync(digest(file(cManifest.file),F.pinCoverSha256)),F.pinCoverDecodedSha256);
const sam=new Int16Array(h.buffer,h.byteOffset,h.byteLength/2);
const t=new Terrain(tManifest,sam),mt=new Terrain(tManifest,sam,[m.ground]);
const c=new Cover(cManifest.width,cManifest.height,bytes,harbour,F.pinCoverSha256,undefined,undefined,F.pinCoverDecodedSha256);
const mc=new Cover(cManifest.width,cManifest.height,bytes,harbour,F.pinCoverSha256,undefined,m.water,F.pinCoverDecodedSha256);
const dx=(t.right-t.left)/c.width,dz=(t.bottom-t.top)/c.height,
 box=(i,j)=>[t.left+(i+.5)*dx,t.top+(j+.5)*dz,t.left+(i+1.5)*dx,t.top+(j+1.5)*dz],
 ix=(x,z)=>[Math.floor((x-t.left)/dx-.5), Math.floor((z-t.top)/dz-.5)];
const gt=mt.coastalGrids[0];
const matrices=cap.cameras.map(({P,V})=>new T.Matrix4().multiplyMatrices(new T.Matrix4().fromArray(P),new T.Matrix4().fromArray(V)));
const [w,hh]=cap.size;
function pixel(x,y,z,k) {
 const v=new T.Vector4(x,y,z,1).applyMatrix4(matrices[k]);
 return v.w<.08?null:[(v.x/v.w*.5+.5)*w,(.5-v.y/v.w*.5)*hh,v.w];
}
const bounds=poss=>{
 const q=poss.filter(Boolean);return q.length?[Math.min(...q.map(p=>p[0])),Math.min(...q.map(p=>p[1])),
  Math.max(...q.map(p=>p[0])),Math.max(...q.map(p=>p[1]))]:null;
};
const oldCoast=coastSegments(c,t),corrected=coastSegments(mc,mt),plan=montagueShoreReview(mc,mt);
assert(plan);
const cells=[];
for(const [i,j] of F.water.contourReviewCells){
 const bb=box(i,j),a=(u,v)=>bytes[2*((j+v)*c.width+i+u)+1]-128,corners=[a(0,0),a(1,0),a(1,1),a(0,1)];
 const curve=strictArc(corners,dx,dz,.047,96,0,corners.includes(0));
 const r=oldCoast.filter(s=>{const ab=ix(.5*(s.ax+s.bx),.5*(s.az+s.bz));return ab[0]===i&&ab[1]===j;});
 const n=corrected.filter(s=>{const ab=ix(.5*(s.ax+s.bx),.5*(s.az+s.bz));return ab[0]===i&&ab[1]===j;});
 const harbourOverlap=harbour.intersects(...bb),foundationBoxOverlap=m.water.intersects(...bb);
 const groundGrid=[gt.x0,gt.z0,gt.x1,gt.z1];const terrainBoxOverlap=bb[2]>=gt.x0&&bb[0]<=gt.x1&&bb[3]>=gt.z0&&bb[1]<=gt.z1;
 let changed=0,reclassified=0,max=0,deltaY=0,curveDistance=0;
 for(let p=0;p<=88;p++)for(let q=0;q<=88;q++){
  const x=bb[0]+p/88*dx,z=bb[1]+q/88*dz,d=c.distance(t,x,z),dn=mc.distance(mt,x,z);
  if(d!==dn)changed++;
  if((d<0)!==(dn<0))reclassified++;
  max=Math.max(max,Math.abs(d-dn));
  deltaY=Math.max(deltaY,Math.abs(t.meshElevation(x,z)-mt.meshElevation(x,z)));
 }
 for(const p of curve.points){
  const x=bb[0]+p[0]*dx,z=bb[1]+p[1]*dz;
  curveDistance=Math.max(curveDistance,Math.abs(c.distance(t,x,z)));
 }
 const vis=matrices.map((q,k)=>bounds(r.flatMap(s=>[[s.ax,s.az],[s.bx,s.bz]].flatMap(([x,z])=>[
   pixel(x,OCEAN_Y,z,k),pixel(x,Math.max(OCEAN_Y+.03,t.meshElevation(x,z)+.72),z,k)]))));
 const approx=matrices.map((q,k)=>bounds(curve.points.flatMap(([u,v])=>{
  const x=bb[0]+u*dx,z=bb[1]+v*dz;
  return [pixel(x,OCEAN_Y-.095,z,k),pixel(x,Math.max(OCEAN_Y,t.meshElevation(x,z)+.12)+.095,z,k)];
 })));
 cells.push({ij:[i,j],bb,corners,curve,oldCoast:r,previewChords:n.length,harbourOverlap,foundationBoxOverlap,terrainBoxOverlap,
  approxDenseCheck:{probes:89*89,changed,reclassified,max,deltaY,curveDistance},oldProjectedBounds:vis,curveProjectedBounds:approx});
}
const oArchive=readFileSync(new URL('../data/montague-bridge/witness/foundation-copc-probes.csv.gz',import.meta.url));
assert.equal(sha(oArchive),'d31c20ea9ad2b5f2ff9acc0f723b9b023c6fa2fd14f70d0ec64eabbafa91a112');
const rows=gunzipSync(oArchive).toString().trim().split('\n').map(l=>l.split(',').map(Number));
const witnesses=rows.map(([lon,lat,y,cls])=>({y,cls,...project(lon,lat)}));
const opened=witnesses.filter(q=>q.cls===9&&c.distance(t,q.x,q.z)>=0&&mc.distance(mt,q.x,q.z)<0);
assert.equal(witnesses.length,2330);assert.equal(opened.length,857);
const proj=matrices.map((q,k)=>{
 const a=opened.map(({x,z})=>pixel(x,OCEAN_Y,z,k)).filter(Boolean),inside=a.filter(p=>p[0]>=0&&p[0]<w&&p[1]>=0&&p[1]<hh);
 const path=Array.from({length:33},(_,i)=>APPROACH_START+(APPROACH_STOP-APPROACH_START)*i/32).map(s=>{
  const {x,z}=montagueSection(s);return pixel(x,measuredDeck(s,0)+.132,z,k);
 });
 const mid=montagueSection(BRIDGE_STOP/2);
 return {wholeProjected:bounds(a),inViewport:inside.length,projectedInViewportBounds:bounds(inside),bridgePath:bounds(path),
  spanMidpoint:pixel(mid.x,measuredDeck(BRIDGE_STOP/2,0)+.132,mid.z,k)};
});
const witnessY=opened.map(({x,z})=>t.contactHeight(x,z,true));
const dh=opened.map(({x,z})=>mt.contactHeight(x,z,false)-t.contactHeight(x,z,true));
function ordered(a){return [Math.min(...a),a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*.5)],Math.max(...a)];}
const report={intent:'Existing data feasibility only. Numerically projects old-derived role support, not native ownership, surveyed banks, a rendering or evidence of a sky hole.',
 base:cap.base,cameraReceipt:cap.sourceReceiptSHA,waterArchive:{wireBytes:file(F.asset).length,wireSHA:sha(file(F.asset)),decodedSHA:F.sha256,bounds:F.water.boundsXZ},
 stock:{coverSHA:F.pinCoverSha256,decodedCoverSHA:F.pinCoverDecodedSha256,terrainSHA:F.pinTerrainSha256,seaPlane:OCEAN_Y,cellSize:[dx,dz],fullCpuCoast:oldCoast.length},
 preview:{groundGrid:[gt.x0,gt.z0,gt.x1,gt.z1],countrywideCpuCoast:corrected.length,knownWestCells:cells},
 directWetClass9:{read:rows.length,newlyWet:opened.length,oldContactMinMedianMax:ordered(witnessY),newMinusOldContactMinMedianMax:ordered(dh),projections:proj}};
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(report,null,2));
export {cap,t,c,oldCoast};
