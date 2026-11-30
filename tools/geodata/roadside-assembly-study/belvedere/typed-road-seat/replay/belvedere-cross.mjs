import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync as inflate} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import*as T from 'three';
const C=resolve(process.argv[2]),base=pathToFileURL(C+'/src/').href;
const H=x=>createHash('sha256').update(x).digest('hex'),J=p=>JSON.parse(read(p));
const K=J('PRELOCK.json');assert.equal(T.REVISION,'187');
const f=J(join(C,'tools/geodata/roadside-assembly-study/belvedere/ramp/BELVEDERE-ANCHORED-RAMP.json'));
assert.equal(f.road,K.roadOrdinal);assert.equal(f.source,K.roadReceiptSHA);assert.equal(f.physicalRouteLengthM,K.roadModelOnly.expectedMetres);
assert.equal(f.rampLengthEachM,K.roadModelOnly.transitionEachEnd);assert.equal(f.maxWidthOriginalRendered,K.roadModelOnly.width);
const F=p=>read(join(C,'public',p));
globalThis.fetch=async input=>{
 const k=String(input).replace(/^\.?\//,'');assert(/^world\//.test(k)&&!k.split('/').includes('..'));
 return new Response(F(k));
};
const fakes=new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop(){}})),set:(o,k,v)=>{o[k]=v;return true;}});
globalThis.document={createElement(k){assert.equal(k,'canvas');return{getContext(){return fakes;}};}};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
registerHooks({load(u,c,n){const a=n(u,c);if(!u.startsWith(base)||!a.source)return a;
 return {...a,source:Buffer.from(a.source).toString().replaceAll('import.meta.env',"({BASE_URL:'/'})")};
}});
const I=s=>import(base+s+'.ts');
const [{Terrain},{Cover},{loadCoastalSurveys},{loadHarbourCover},{World},{geographic,project},{FIXED_STEP,spawn,step,neutral},{observerView},{decodeRoads},{SITES}]=await Promise.all(
 ['sim/terrain','sim/cover','sim/coastal-terrain','sim/harbour-cover','render/world','sim/geo','sim/flight','sim/observer-view','render/roads','sim/places'].map(I));
const t=JSON.parse(F('world/terrain.json')),cov=JSON.parse(F('world/cover.json')),raw=inflate(F('world/'+t.file)),cv=inflate(F('world/'+cov.file));
assert.equal(H(raw),t.sha256);assert.equal(H(cv),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const te=new Terrain(t,new Int16Array(Uint8Array.from(raw).buffer),await loadCoastalSurveys('/world/'));
const cover=new Cover(cov.width,cov.height,Uint8Array.from(cv),await loadHarbourCover('/world/'),cov.compressedSha256),scene=new T.Scene();
const world=new World(scene,te,new T.Texture(),{},cover,new T.Texture());
world.request=()=>{}; // do not load/render color for this initial-value calculation
const surface=(x,z)=>world.surface(x,z);
const roadraw=inflate(F('world/roads.bin.gz'));
assert.equal(H(roadraw),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');
const road=decodeRoads(Uint8Array.from(roadraw).buffer)[K.roadOrdinal]; assert(road.points.length>=2);
const roadContact=join(C,'tools/geodata/roadside-assembly-study/belvedere/BELVEDERE-SOURCE-GROUND.json');
assert.equal(H(read(roadContact)),K.sourceEdgeReceiptSHA);
const note=J(roadContact);assert.equal(note.road,K.roadOrdinal);assert.equal(note.alignment.length,47);
const pts=note.alignment.map(v=>new T.Vector2(v.originalEdge[0],v.originalEdge[2]));
const tangent=pts.at(-1).clone().sub(pts[0]).normalize();
const u=new T.Vector2(-tangent.y,tangent.x);if(u.y<0)u.negate();
const xy=pts[23].clone().addScaledVector(u,-280).addScaledVector(tangent,28),ll=geographic(xy.x,xy.y);
const heading=(Math.atan2(u.x,-u.y)*180/Math.PI+360)%360;
const d={id:'detached-belvedere-cross-road-scout',name:'Belvedere cross-road virtual source scout',region:'Queens County',...ll,heading,height:K.placeHeightAboveOriginalSpawnFloorM,
 note:'Source-only stock virtual course. Not a real navigation route or a selectable game start.'};
assert(!SITES.some(x=>x.id===d.id));assert(project(ll.lon,ll.lat).x-xy.x<1e-8);
const version=Object.fromEntries(['src/sim/flight.ts','src/sim/observer-view.ts','src/sim/terrain.ts','src/render/world.ts','src/main.ts','src/render/roads.ts'].map(p=>[p,H(read(join(C,p)))]));
const schedule=[];
for(const hz of K.modelPaintSchedulesHz){
 const f=spawn(d,surface),root=[f.x,f.y,f.z],camera=new T.PerspectiveCamera(53,1200/760,.08,350000),aim=new T.Vector3(),target=new T.Vector3(),eye=new T.Vector3(),xs=[];
 let acc=0,j=0,q=0,prev=0,oldTime=0,agl=Infinity,minDry=Infinity,ground=[];
 const frameDT=1/hz,transition=[];
 for(let k=1;k<=hz*32;k++){
  acc+=frameDT;
  while(acc+1e-12>=FIXED_STEP){
   step(f,neutral,surface,FIXED_STEP);acc-=FIXED_STEP;
   const g=surface(f.x,f.z);
   assert(g.land&&!g.runway&&f.status==='flying','true ground/contact guard');
   agl=Math.min(agl,f.y-g.height);minDry=Math.min(minDry,cover.distance(te,f.x,f.z));
   ground.push([f.time,f.x,f.y,f.z,g.height]);
  }
  const d0=Math.hypot(f.x-root[0],f.z-root[2]);
  let snap=false;
  if(q<3&&d0>=K.nominalModelNativeVTransitionTravelM[q]&&d0>prev){
   q++;snap=(q===3);transition.push({view:q,realAdvanceOpportunityM:d0,time:f.time});
  }
  if(q===3){
   const c=observerView(f,camera.aspect);
   eye.set(...c.eye);eye.y=Math.max(world.groundHeight(eye.x,eye.z)+.58,eye.y);
   target.set(...c.target);
   if(snap){camera.position.copy(eye);aim.copy(target);}
   else{camera.position.lerp(eye,1-Math.exp(-frameDT*7));aim.lerp(target,1-Math.exp(-frameDT*10));}
   camera.lookAt(aim);camera.updateMatrixWorld();
  }
  if(j<K.chronologicalSnapshotWindowsM.length&&d0>=K.chronologicalSnapshotWindowsM[j][0]){
   const cut=K.chronologicalSnapshotWindowsM[j];assert(d0<cut[1]&&prev<cut[0]&&f.time>oldTime&&q===3);
   xs.push({cut,actualModeledTravel:d0,previousTravel:prev,time:f.time,priorTime:oldTime,
    f:[f.x,f.y,f.z],head:f.heading,bank:f.bank,pitch:f.pitch,throttle:f.throttle,
    P:camera.projectionMatrix.toArray(),V:camera.matrixWorldInverse.toArray(),eye:camera.position.toArray()});
   j++;
  }
  if(j===K.chronologicalSnapshotWindowsM.length)break;
  prev=d0;oldTime=f.time;
 }
 assert(xs.length===K.chronologicalSnapshotWindowsM.length&&q===3&&transition.at(-1).realAdvanceOpportunityM<35);
 assert(agl>=K.worldClearanceNoSpecialGrades.minPlaneCenterAGLMThroughExit);
 schedule.push({hz,root,minAGLm:agl,closedLandCoverGMinimumM:minDry,transition,views:xs,wholeCheckedPathEdges:ground.filter((q,j)=>j%15===0)});
}
console.log(JSON.stringify({scope:K.scope,prelock:H(read('PRELOCK.json')),
 exactAppSourceHashes:version,site:d,schedule,initialRoadCentres:road.points.map(({x,z})=>[x,z]),
 physical:{originalRoadGzipRaw:H(roadraw),existingDtmTerrainDecoded:H(raw),coverDecoded:H(cv),stockRoadFlags:road.flags,virtualRoadModel:K.roadModelOnly}},null,2));
