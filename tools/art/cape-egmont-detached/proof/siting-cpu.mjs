/** Existing sources only. No browser, survey queries, placement or permits. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {Buildings} from '../../../../src/render/buildings.ts';
import {Terrain} from '../../../../src/sim/terrain.ts';
import {Cover} from '../../../../src/sim/cover.ts';
import {project,geographic} from '../../../../src/sim/geo.ts';
import {SITES} from '../../../../src/sim/places.ts';
import {spawn,step,neutral,FIXED_STEP} from '../../../../src/sim/flight.ts';
import {egmontTower} from '../tower.ts';
const blob=n=>readFileSync(new URL('../../../../public/world/'+n,import.meta.url));
const sha=b=>createHash('sha256').update(typeof b==='string'?b:Buffer.from(b.buffer,b.byteOffset,b.byteLength)).digest('hex');
const raw=n=>Uint8Array.from(gunzipSync(blob(n)));
const stock=JSON.parse(blob('terrain.json')),stockCover=JSON.parse(blob('cover.json')),heights=raw(stock.file),coverBytes=raw(stockCover.file);
assert.equal(sha(heights),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(sha(coverBytes),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const t=new Terrain(stock,new Int16Array(heights.buffer)),cover=new Cover(stockCover.width,stockCover.height,coverBytes);
const index=blob('buildings/index.json'),packmeta=JSON.parse(index),tile=packmeta.tiles.find(r=>r.id==='q0230');
assert.equal(sha(index),'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0');
assert.deepEqual([tile.count,tile.offset,tile.bytes],[741,188124,33089]);
const wire=blob('buildings/tiles.pack').subarray(tile.offset,tile.offset+tile.bytes);
const wireSHA=sha(wire);
assert.equal(wireSHA,'e7ba39cbb07279521219cf7acfd264786241ca709f0fce9c89ace9a208db3fab');
const features=JSON.parse(gunzipSync(wire)).features, row=features[258];
assert.equal(features.length,741);
assert.equal(row.footprint.length,7);assert.equal(row.height,13.76);
const land=(x,z)=>cover.distance(t,x,z)>=0;
const surface=(x,z)=>({height:t.contactHeight(x,z,land(x,z)),land:land(x,z),runway:false});
const outline=row.footprint.map(p=>project(...p)),ccg=[-(64+8/60+2.4/3600),46+24/60+6.6/3600],p=project(...ccg);
function ring(v,p){
 const l=v.map(a=>[a.x-p.x,a.z-p.z]);let area2=0,cx=0,cz=0,dmin=Infinity,inPoly=false;
 for(const [i,[x,z]] of l.entries()){
  const [r,s]=l[(i+1)%l.length],cross=x*s-z*r,a=r-x,b=s-z,k=Math.max(0,Math.min(1,-(x*a+z*b)/(a*a+b*b||1)));
  area2+=cross;cx+=(x+r)*cross;cz+=(z+s)*cross;dmin=Math.min(dmin,Math.hypot(x+k*a,z+k*b));
  if((z>0)!==(s>0)&&x+(r-x)*(-z)/(s-z)>0)inPoly=!inPoly;
 }
 return {area:Math.abs(area2)/2,centre:[p.x+cx/(3*area2),p.z+cz/(3*area2)],distance:inPoly?-dmin:dmin};
}
const q=ring(outline,p);
const neighbour=ring(features[38].footprint.map(v=>project(...v)),p);
const edges=outline.map(({x,z},i)=>{
 const n=outline[(i+1)%outline.length],ux=n.x-x,uz=n.z-z;
 return {metres:Math.hypot(ux,uz),bearingFromNorthDegrees:(Math.atan2(ux,-uz)*180/Math.PI+360)%360};
});
const mm=new T.Scene(),H=new Buildings(mm,t,[tile],null,packmeta.sha256);
const m=H.generate(features,H.tiles[0],false,258,false,wireSHA),g=m.geometry;
const [l,r]=m.userData.beaconTriangles;
const a=g.attributes,base=m.position.toArray();
const pos=Array.from({length:r-l},(_,i)=>new T.Vector3().fromBufferAttribute(a.position,l+i).add(m.position));
const top=[...a.topFlag.array.subarray(l,r)];
const pts=pos.map(v=>v.toArray()),bounds=new T.Box3().setFromPoints(pos);
const attrs=Object.fromEntries(Object.entries(a).map(([k,v])=>[k,{whole:sha(v.array),
 local:sha(v.array.subarray(l*v.itemSize,r*v.itemSize))}]));
const factory=egmontTower(),artSHA=sha(readFileSync(new URL('../tower.ts',import.meta.url)));
assert.equal(artSHA,'14853a50fc39c8fd7cdc6211ba14bf01290ad09a849ca459217738122f4faa84');
const white=factory.children.find(c=>c.material.vertexColors&&c.material.map&&c.material.bumpMap);
assert(white);
const wp=white.geometry.attributes.position.array, trim=wp.subarray(wp.length-72*3);
const trimAABB=new T.Box3();
for(let k=0;k<trim.length;k+=3)trimAABB.expandByPoint(new T.Vector3(trim[k],trim[k+1],trim[k+2]));
const A=[q.centre[0],q.centre[1]];
const dryY=(x,z)=>surface(x,z).height;
const boxSamples=[];for(let iz=0;iz<=32;iz++)for(let ix=0;ix<=32;ix++){
 const x=A[0]-3.55+7.1*ix/32,z=A[1]-3.55+7.1*iz/32;
 boxSamples.push([x,z,cover.distance(t,x,z),dryY(x,z)]);
}
const min=(data,k)=>Math.min(...data.map(q=>q[k])),max=(data,k)=>Math.max(...data.map(q=>q[k]));
const [tu,tv]=t.uv(A[0],A[1]);
const nearest=SITES.map(s=>{const p=project(s.lon,s.lat);return [s.id,Math.hypot(p.x-A[0],p.z-A[1])];})
 .sort((a,b)=>a[1]-b[1]).slice(0,5);
const geo=geographic(A[0]-700,A[1]-42),start={id:'cape-egmont-cpu-route-prospect',name:'Cape Egmont detached survey pass',
 region:'Prince County',...geo,heading:90,height:64,note:'Game-only route forecast; not installed.'};
const f=spawn(start,surface),origin=[f.x,f.z],look=new T.Vector3(),cam=new T.PerspectiveCamera(53,1080/700,.08,350000),pv=new T.Matrix4();
const planes=new T.Frustum(),eye=new T.Vector3(),target=new T.Vector3(),forw=new T.Vector3();
function camFrame(first){
 forw.set(Math.sin(f.heading),0,-Math.cos(f.heading));
 eye.set(f.x,f.y+4.2,f.z).addScaledVector(forw,-16.8);
 eye.y=Math.max(eye.y,surface(eye.x,eye.z).height+.58);
 target.set(f.x,f.y+1.18+Math.sin(f.pitch)*4.5,f.z).addScaledVector(forw,7.8);
 if(first){cam.position.copy(eye);look.copy(target);}
 else{cam.position.lerp(eye,1-Math.exp(-FIXED_STEP*7));look.lerp(target,1-Math.exp(-FIXED_STEP*10));}
 cam.lookAt(look);cam.updateMatrixWorld();
}
let floor=Infinity;camFrame(true);
const thresholds=[420,535,820],frames=[];
for(let i=1;i<=3000&&frames.length<thresholds.length;i++){
 step(f,neutral,surface);camFrame(false);
 const here=Math.hypot(f.x-origin[0],f.z-origin[1]);floor=Math.min(floor,f.y-surface(f.x,f.z).height);
 const window=thresholds[frames.length];if(here<window)continue;
 planes.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const inClip=pos.filter(x=>planes.containsPoint(x)),ss=inClip.map(x=>{
  const p=x.clone().project(cam);return [(p.x+1)*540,(1-p.y)*350];});
 const screen=ss.length?[min(ss,0),min(ss,1),max(ss,0),max(ss,1)]:null;
 frames.push({window,at:here,time:f.time,plane:[f.x,f.y,f.z],camera:cam.position.toArray(),
  stockSpanFullBoxInFrustum:planes.intersectsBox(bounds),stockVertsInClip:inClip.length,stockBoxScreenOfInsideVertices:screen,
  oldMToTower:Math.hypot(cam.position.x-A[0],cam.position.z-A[1])});
}
assert.equal(frames.length,3);assert(frames.slice(0,2).every(f=>f.stockVertsInClip===pos.length));assert.equal(frames[2].stockSpanFullBoxInFrustum,false);
const output={scope:'Mapped identity matches signed AEB roof envelope only. No certified footprint, yaw, seat, native frame, high resolution geography or current site conditions.',
 authority:{ccg:"https://notmar.gc.ca/publications/list-lights/atl/atl942-en",wgs84PublishedPoint:ccg,wireSHA,indexSHA:sha(index),
  archive:tile,recordSHA:sha(JSON.stringify(row)),originalTerrainSHA:sha(heights),originalDecodedCoverSHA:sha(coverBytes),artSHA},
 site:{terrainTile:[Math.floor(tu*32),Math.floor(tv*22)],roofRingVertices:row.footprint.length,oldShape:q,otherNearbyBuilding:neighbour,
  approximateMappedEdges:edges,stockLodNote:'Atlas 47m cover plus terrain only, not attached fine receiver.',
  detachedOuterBodyBase:{size:6.8972,area:6.8972**2},ownCentreStockGroundHeight:dryY(...A),
  simulated7p1mSeatSamples:{n:boxSamples.length,cover:[min(boxSamples,2),max(boxSamples,2)],height:[min(boxSamples,3),max(boxSamples,3)]},
  realSeatAndBearingQualified:false,nearestListedStockSites:nearest},
 originalMesh:{nonIndexed:!g.index,vertices:a.position.count,span:[l,r],originalRoleVerts:{roof:top.filter(v=>v>.5).length,
  wall:top.filter(v=>v===0).length},origin:base,bounds:[bounds.min.toArray(),bounds.max.toArray()],attrs},
 oldCorniceAuthoredScope:{wholePosVertices:wp.length/3,tailVertices:trim.length/3,tailPositionSHA:sha(trim),
  box:[trimAABB.min.toArray(),trimAABB.max.toArray()]},
 route:{status:'Prospective nonproduction sim course. CPU forecast only; no true raster, coverage or collision clearance claim.',
  exactSpawn:start,worldOrigin:origin,fullyUnmodifiedOwnerSpan:[l,r],ordinaryNeutralFrameThresholds:thresholds,toleranceForwardM:6.5,
  firstCrossings:frames,planeClearanceInCoarseCpuFlightM:floor},
};
console.log(JSON.stringify(output,null,2));
