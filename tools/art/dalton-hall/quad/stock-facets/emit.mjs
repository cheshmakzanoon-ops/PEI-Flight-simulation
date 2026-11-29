import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {registerHooks} from 'node:module';
import * as T from 'three';
import {seatPath,makeWalkSurface,signed,bounds,boxBetween,plane} from './seat.ts';

const [repoPath,outPath]=process.argv.slice(2);assert(repoPath&&outPath,'usage: node emit.mjs REPO EMPTY_OUTPUT');
const repo=resolve(repoPath),out=resolve(outPath),scope=pathToFileURL(repo+'/src/').href;
const sha=b=>createHash('sha256').update(b).digest('hex');
const data=p=>readFileSync(join(repo,p)),text=p=>JSON.parse(data(p));
const pin=(p,h)=>{const b=data(p);assert.equal(sha(b),h,p+' is not the enrolled byte source');return b;};
const raw=(b,h)=>{const v=gunzipSync(b);assert.equal(sha(v),h,'wrong packed decoded authority');return v;};
const snapshot=path=>import(pathToFileURL(join(repo,path)).href);
const array=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const art='tools/art/dalton-hall/',odbl='data/odbl/dalton-heritage-quad/',pub='public/world/';
const pins={
 [art+'study-data.json']:'29548c7b8c67fac4d88633e254701c1f24f2a41151daa73696ee37fb0a240351',
 [art+'quad/quad-ground.ts']:'7812dc3118bc009e9fe7022c103c85302c1003c474839386ff6e444ce5de39e3',
 [odbl+'draped-walkway.json']:'8d2b6c6892722fef88990d853908f97285bd3a2914f3f4a3ea43b44543d364b7',
 [odbl+'ways.json']:'d78c667b089e44222e0958d39e803c883411b50426027da5b3eae23c3b5e1b0c',
 'src/render/world.ts':'cb3e45fedddd45a71d28c127cb9de0418f5a056c687d5950eacc91f608b46371',
 'src/sim/terrain.ts':'28e7d7bb77b24a5a6eff45ec6aec60767142a854118ada4e385a1c5957d3393f',
 'src/render/dalton-main-hip.ts':'b222590f65464603115f354f3e1024c112fef82b33d54dff0ebad0c4aec43690',
 'src/render/roads.ts':'dbdce54ac6b3b02ab08ad785454a303d89218be038bfda55d30cde544322bd77',
 'src/render/sidewalks.ts':'02ca9fbc0e85283e1f20a9a3f88c5ea36d5b73d54a66be53a476be6201b7d965',
 'src/render/parking-surfaces.ts':'bbf91d4f079d34879e254b07716725a2366048c3ecbd06133a7990a6ca905fa5',
 'src/sim/places.ts':'1d1b57c2304216b3f2dba589c6592b3a01b067d5e0c06956e893a83e324f28e4',
 'src/app/dalton-campus-option.ts':'21ac54904037edfb5469c2d4c2c524e94fe64c07c1363c2342305114f587ac1e',
 [pub+'terrain.json']:'77c9417c6bd4f4286ea4ca86a4625be30f779f33272dd7a8a4af13e001de7e98',
 [pub+'cover.json']:'4834b7598fe4c34fc9a1ac1f3a13229d4fe483a19361b2e90250adbf874c68ab',
 [pub+'buildings/index.json']:'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0',
 [pub+'buildings/tiles.pack']:'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557',
 [pub+'height.bin.gz']:'02f3aa212664f267b013f476762940c5ffc0a4af74a5bbf7267e812ae4f3ffa4',
 [pub+'cover.bin.gz']:'46a4f4736a885576fa0529cd0f91bacdbfd47e3bfd719130ba3446c52c245863',
 [pub+'roads.bin.gz']:'27ea93f400d75b7f3f6673dfe7d91f0ef6e8ea5a207ba6e30908538fbeb3e0d0',
};
for(const [p,h] of Object.entries(pins))pin(p,h);
assert.equal(T.REVISION,'187');
registerHooks({load(url,c,n){const a=n(url,c);return a.source&&url.startsWith(scope)?
 {...a,source:Buffer.from(a.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:a;}});
const [{project,geographic},{Terrain},{Cover},{World},{DALTON_MAIN_HIP},{WORLD_COLS,WORLD_ROWS,SURVEY_LOD,GROUND_LIFT},
 {decodeSidewalks,walkSections},{SIDEWALKS},{decodeParkingSurfaces},{MAPPED_PARKING},{decodeRoads},
 {RUNWAYS,runwayAt},{DALTON_CAMPUS_ROUTE},{FIXED_STEP,neutral,spawn,step}]=await Promise.all([
 'src/sim/geo.ts','src/sim/terrain.ts','src/sim/cover.ts','src/render/world.ts','src/render/dalton-main-hip.ts',
 'src/sim/coastal-terrain.ts','src/render/sidewalks.ts','src/render/sidewalks.generated.ts','src/render/parking-surfaces.ts',
 'src/render/parking-surfaces.generated.ts','src/render/roads.ts','src/sim/places.ts','src/app/dalton-campus-option.ts',
 'src/sim/flight.ts'].map(snapshot));

const study=text(art+'study-data.json'),planInput=text(odbl+'draped-walkway.json'),ways=text(odbl+'ways.json');
const previousId=['1568338914','1568338915','1568692025','258637450'];
assert.deepEqual(ways.ways.filter(q=>q.type==='footway').map(q=>q.id).sort(),previousId);
assert.deepEqual(Object.keys(planInput.widthsModelM).sort(),previousId);
assert.deepEqual(ways.ways.filter(q=>q.type==='steps').map(q=>q.id),['1568692024']);
assert.equal(ways.license,'ODbL 1.0');assert.deepEqual(study.origin,DALTON_MAIN_HIP.rows[0].center);
const O=[4722.036062017916,27035.379604540376];
assert.deepEqual(study.origin,O);const local=p=>[p.x-O[0],p.z-O[1]];
const mapll=([a,b])=>local(project(a,b));
const signedRow=DALTON_MAIN_HIP.rows[0];
let maxFit=0;
assert.equal(study.localXZ.length,31);assert.equal(signedRow.footprint.length,31);
for(let i=0;i<31;i++){const [x,z]=mapll(signedRow.footprint[i]);maxFit=Math.max(maxFit,Math.hypot(study.localXZ[i][0]-x,study.localXZ[i][1]-z));}
assert(maxFit<=2e-12,'31-point literal translation missing');
const plan=[]; // Established winding/order from quad-ground.ts; deliberately no height data access.
for(const poly of planInput.geometry){
 const ring=poly.map(rr=>rr.map(([x,,z])=>new T.Vector2(x,-z))),flat=poly.flat();
 for(const indices of T.ShapeUtils.triangulateShape(ring[0],ring.slice(1))){
  const xyz=indices.map(i=>flat[i]);const xz=xyz.map(([x,,z])=>[x,z]);
  const a=signed(...xz);if(Math.abs(a)<1e-10)continue;
  const parent=(a<0?xz:[xz[0],xz[2],xz[1]]).map(q=>q.map(Math.fround));
  plan.push({face:plan.length,points:parent});
 }
}
assert.equal(plan.length,1240);const planBox=bounds(plan.flatMap(q=>q.points));

const tm=text(pub+'terrain.json'),cm=text(pub+'cover.json');
const tb=raw(data(pub+'height.bin.gz'),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
const cb=raw(data(pub+'cover.bin.gz'),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const terrain=new Terrain(tm,new Int16Array(array(tb))),cover=new Cover(cm.width,cm.height,cb);
const W=(terrain.right-terrain.left)/WORLD_COLS,H=(terrain.bottom-terrain.top)/WORLD_ROWS;
assert.equal(SURVEY_LOD,112);assert.equal(GROUND_LIFT,.12);
const i=16,j=15,x0=terrain.left+i*W,z0=terrain.top+j*H;
const tile={i,j,x0,z0,w:W,d:H},mk=World.prototype.patch;
assert.equal(typeof mk,'function');assert.equal(typeof World.prototype.previewRim,'function');
const old=mk.call({terrain,mat:new T.MeshBasicMaterial()},x0,z0,W,H,112);
assert.equal(old.userData.subdiv,112);assert.equal(old.geometry.attributes.position.count,12769);
assert.equal(old.geometry.index.count,75264);assert.equal(old.userData.coastalSurvey,undefined);
old.updateMatrixWorld(true);
const before={P:sha(Buffer.from(array(old.geometry.attributes.position.array))),UV:sha(Buffer.from(array(old.geometry.attributes.uv.array))),
 N:sha(Buffer.from(array(old.geometry.attributes.normal.array))),E:sha(Buffer.from(array(old.geometry.index.array)))};
const p=old.geometry.attributes.position,e=old.geometry.index;
const rim=World.prototype.previewRim.call({terrain,byId:new Map()},tile);
assert.equal(rim.key,'112:112,112,112,112');
let alteredRim=0;
for(const [idx,y] of rim.edge){if(p.getY(idx)!==y)alteredRim++;p.setY(idx,y);}
const receiverP=sha(Buffer.from(array(p.array)));
const faces=[],tileMatrix=old.matrixWorld.elements;
for(let k=0;k<e.count;k+=3){
 const points=[0,1,2].map(di=>{
  const n=e.getX(k+di);
  return [p.getX(n)+tileMatrix[12]-O[0],p.getY(n),p.getZ(n)+tileMatrix[14]-O[1]];
 });
 if(boxBetween(planBox,bounds(points.map(([x,,z])=>[x,z])))<=.02)faces.push({face:k/3,points});
}
const {result,report}=seatPath(plan,faces);
assert.deepEqual(report.originalReceiverFloors,[24813,25034,25035,25036,25037]);
const southSeamM=z0+H-O[1]-planBox[3];assert(southSeamM>3.8&&southSeamM<3.9);
assert(Math.abs(report.sourceArea-planInput.sourceUnionAreaM2)<5e-5);
const enrolled=faces.filter(q=>report.originalReceiverFloors.includes(q.face));
const addressed=[...new Set(report.originalReceiverFloors.flatMap(f=>[0,1,2].map(i=>e.getX(f*3+i))))].sort((a,b)=>a-b);
const localSeat=addressed.map(i=>[i,p.getX(i),p.getY(i),p.getZ(i)]);
const supportP32=sha(Buffer.from(array(new Float32Array(localSeat.flatMap(q=>q.slice(1))))));
const sameReceiver=(A,B,C,D)=>{
 const byId=new Map([['16-14',{lod:A}],['17-15',{lod:B}],['16-16',{lod:C}],['15-15',{lod:D}]]);
 const t=World.prototype.previewRim.call({terrain,byId},tile),edge=new Map(t.edge);
 return {key:t.key,localYChanges:localSeat.filter(([idx,,y])=>edge.has(idx)&&edge.get(idx)!==y).map(([idx,,y])=>[idx,y,edge.get(idx)])};
};
let offchartPermutations=0;
for(const a of [8,56,112])for(const b of [8,56,112])for(const d of [8,56,112]){
 assert.deepEqual(sameReceiver(a,b,112,d).localYChanges,[]);offchartPermutations++;
}
const lowerSouth=[56,8].map(v=>sameReceiver(112,112,v,112));
assert(lowerSouth.some(q=>q.localYChanges.length),'south LOD can materially resew enrolled shape');

let minAdjacentLift=Infinity,maxAdjacentLift=-Infinity,positivePlaneVisits=0;
for(let i=0;i<result.position.length;i+=3){
 const [x,y,z]=result.position.slice(i,i+3);let found=0;
 for(const q of enrolled){
  const [a,b,c]=q.points.map(([x,,z])=>[x,z]),sgn=Math.sign(signed(a,b,c));
  if([[a,b],[b,c],[c,a]].some(([u,v])=>sgn*signed(u,v,[x,z])< -8e-6*Math.hypot(v[0]-u[0],v[1]-u[1])))continue;
  const gap=y-plane(q.points).y(x,z);minAdjacentLift=Math.min(minAdjacentLift,gap);maxAdjacentLift=Math.max(maxAdjacentLift,gap);found++;
 }
 assert(found,'quantized piece without a valid adjoining owner');positivePlaneVisits+=found;
}
assert(minAdjacentLift>.03299&&maxAdjacentLift<.03301);
const mesh=makeWalkSurface(result,O);
assert.equal(mesh.geometry.getAttribute('position').count,report.drawTriangles*3);assert.equal(mesh.geometry.index,null);
assert.equal(mesh.geometry.groups.length,0);assert.equal(mesh.material.map,null);
assert(!mesh.castShadow&&!mesh.receiveShadow&&!mesh.material.transparent&&mesh.material.depthTest&&mesh.material.depthWrite);

function rangeIndices(w,h,filter){
 const [u,v]=terrain.uv(planBox[0]+O[0]-.10,planBox[1]+O[1]-.10),
 [U,V]=terrain.uv(planBox[2]+O[0]+.10,planBox[3]+O[1]+.10),delta=filter?.5:0;
 assert(u>=0&&v>=0&&U<1&&V<1);
 const f=(lo,hi,n)=>[Math.floor(lo*n-delta),Math.floor(hi*n-delta)+(filter?1:0)];
 const [a,b]=f(u,U,w),[c,d]=f(v,V,h);const out=[];
 for(let y=c;y<=d;y++)for(let x=a;x<=b;x++)out.push(y*w+x);
 return out;
}
const dryIds=rangeIndices(cover.width,cover.height,true),landIds=rangeIndices(tm.width,tm.height,false);
const dryCodes=dryIds.map(i=>cover.bytes[i*2+1]);assert(dryCodes.every(b=>b>=192));
assert(landIds.every(i=>terrain.samples[i]>0),'source land no-data fallback forbidden');

function within(p,loop){
 let ok=false;
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const [x,z]=loop[i],[X,Z]=loop[j];
  if((z>p[1])!==(Z>p[1])&&p[0]<(X-x)*(p[1]-z)/(Z-z)+x)ok=!ok;
 }
 return ok;
}
function pSeg(p,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],n=dx*dx+dz*dz;
 const l=n?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/n)):0;
 return Math.hypot(p[0]-a[0]-dx*l,p[1]-a[1]-dz*l);
}
function edgeDist(a,b,c,d){
 const [s,t,u,v]=[signed(a,b,c),signed(a,b,d),signed(c,d,a),signed(c,d,b)];
 if(s*t<0&&u*v<0)return 0;
 return Math.min(pSeg(a,c,d),pSeg(b,c,d),pSeg(c,a,b),pSeg(d,a,b));
}
const near=[];
function add(kind,id,q){
 assert(q.length>=3&&q.flat().every(Number.isFinite));
 const box=bounds(q);
 if(boxBetween(planBox,box)<=32)near.push({kind,id,q,box});
}
function roadRect(a,b,w){
 const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
 if(!L)return [[a[0]-w,a[1]-w],[a[0]+w,a[1]-w],[a[0]+w,a[1]+w],[a[0]-w,a[1]+w]];
 const u=[w*dz/L,-w*dx/L];
 return [[a[0]+u[0],a[1]+u[1]],[b[0]+u[0],b[1]+u[1]],
  [b[0]-u[0],b[1]-u[1]],[a[0]-u[0],a[1]-u[1]]];
}
assert.equal(SIDEWALKS.sha256,'e2dce7c86c4b5cd45ea45fb92ed89c2ae504306e4349e1291e627a669630e384');
assert.equal(MAPPED_PARKING.sha256,'071f8b599e27afcda8a1924cb152135f342c47756de1667fea28c0fdbb294303');
const oldWalk=decodeSidewalks(array(raw(data(pub+SIDEWALKS.asset),SIDEWALKS.sha256)));
for(const t of oldWalk)for(const [i,path] of t.paths.entries()){
 const q=walkSections(path);
 for(let k=1;k<q.length;k++){const [a,b]=q[k-1],[d,c]=q[k];add('sidewalk',t.id+':'+i+':'+k,[a,b,c,d].map(local));}
}
const oldPark=decodeParkingSurfaces(array(raw(data(pub+MAPPED_PARKING.asset),MAPPED_PARKING.sha256)));
for(const p of oldPark)for(const [i,style] of p.lots.entries())for(const [band,polys] of style.slice(1).entries())
 for(const [k,loops] of polys.entries())add('parking',p.id+':'+i+':'+band+':'+k,loops[0].map(([x,z])=>local({x:p.ox+x*.001,z:p.oz+z*.001})));
const oldRoad=decodeRoads(array(raw(data(pub+'roads.bin.gz'),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1')));
for(const [i,r] of oldRoad.entries())for(let k=1;k<r.points.length;k++)
 add('road',i+':'+k,roadRect(local(r.points[k-1]),local(r.points[k]),[2,2.8,3.6,4.8,6.4][r.flags&7]));
const runways=[];
for(const r of RUNWAYS){const poly=roadRect(local(r.p),local(r.q),r.width*.5);runways.push({id:r.id,boxDistance:boxBetween(planBox,bounds(poly))});add('runway',r.id,poly);}
const index=text(pub+'buildings/index.json'),pack=data(pub+'buildings/tiles.pack');
assert.equal(sha(pack),index.sha256);
const checkedTiles=[];
for(const t of index.tiles){
 const [w,s,e,n]=t.bounds,bb=bounds([[w,s],[w,n],[e,s],[e,n]].map(mapll));
 if(boxBetween(planBox,bb)>32)continue;
 checkedTiles.push(t.id);
 const part=pack.subarray(t.offset,t.offset+t.bytes);assert.equal(sha(part),t.sha256);
 const h=JSON.parse(gunzipSync(part)).features;assert.equal(h.length,t.count);
 if(t.id==='q1200031'){
  assert.equal(t.sha256,DALTON_MAIN_HIP.digest);
  assert.deepEqual(h[112].footprint,signedRow.footprint);
 }
 for(const [i,f] of h.entries())add('building',t.id+':'+i,f.footprint.map(mapll));
}
assert(checkedTiles.includes('q1200031'));
const byCategory={};for(const kind of ['building','sidewalk','parking','road','runway'])
 byCategory[kind]={checked:0,minClearanceM:32,nearest:'none within 32 m bbox (lower bound)'};
for(const {kind,id,q,box} of near){
 const r=byCategory[kind];r.checked++;
 for(const t of plan){
  const u=t.points,lb=boxBetween(box,bounds(u));if(lb>=r.minClearanceM)continue;
  let d=(u.some(p=>within(p,q))||q.some(p=>within(p,u)))?0:Infinity;
  if(d)for(let i=0;i<q.length;i++)for(let k=0;k<3;k++)d=Math.min(d,edgeDist(q[i],q[(i+1)%q.length],u[k],u[(k+1)%3]));
  if(d<r.minClearanceM){r.minClearanceM=d;r.nearest=id;}
 }
}
assert(Object.values(byCategory).every(q=>q.minClearanceM>=.10),'protected mapped co-owner at or inside 0.10m reserve');

const floor=(x,z)=>{const land=cover.distance(terrain,x,z)>=0;return {height:terrain.contactHeight(x,z,land),land,runway:!!runwayAt(x,z)};};
const f=spawn(DALTON_CAMPUS_ROUTE,floor),first=[f.x,f.z],center=[x0+W/2,z0+H/2],south=[center[0],center[1]+H];
let maxCenter=0,maxSouth=0,minAgl=Infinity,maxAgl=-Infinity,maxVisit=0;
for(let k=0;k<1600&&maxVisit<430;k++){
 step(f,neutral,floor,FIXED_STEP);assert.equal(f.status,'flying');
 maxVisit=Math.hypot(f.x-first[0],f.z-first[1]);if(maxVisit<190)continue;
 maxCenter=Math.max(maxCenter,Math.hypot(f.x-center[0],f.z-center[1])+17);
 maxSouth=Math.max(maxSouth,Math.hypot(f.x-south[0],f.z-south[1])+17);
 const agl=f.y-floor(f.x,f.z).height;minAgl=Math.min(minAgl,agl);maxAgl=Math.max(maxAgl,agl);
}
assert(maxVisit>=430&&maxCenter<5300&&maxSouth<5300);
const limit={maxCenter,maxSouth,minAgl,maxAgl,physicalPredicatesOnly:true,shadowOrCanopyQualification:false,controllerOrBrowserQualification:false};
const copies={position:result.position,normal:result.normal,receiverFace:result.receiverFace,pathFace:result.pathFace};
const digest=Object.fromEntries(Object.entries(copies).map(([key,v])=>[key,{bytes:v.byteLength,sha256:sha(Buffer.from(array(v)))}]));
const receipt={scope:'Detached no raster; adapted ODbL plan only, signed regular render owner and registered N112/N112 south seam required. No terrain, collision, photos, product or old alpha authority.',
 origin:O,maxFitM:maxFit,pathWays:previousId,excludedStepsId:'1568692024',assumedWidthsInPlanM:planInput.widthsModelM,originalColorsAndGradesNotMeasured:true,
 source:{q:'q1200031',ordinal:112,originalPlan:planInput.sourceUnionAreaM2,fixtures:pins,
  fineStudioHeightsUsed:false,terrainDecoded:sha(tb),coverDecoded:sha(cb),sidewalkDecoded:SIDEWALKS.sha256,parkingDecoded:MAPPED_PARKING.sha256},
 receiver:{tile:'16-15',requiredSouthTile:'16-16',representativeWholeTileSeam:rim.key,offchartPermutations,southLODNegatives:lowerSouth,localSeat,supportP32,N112Regular:true,edgeYChangedAt112:alteredRim,southSeamM,
  matrix:tileMatrix,beforeP:before.P,representativeWholeP:receiverP,UV:before.UV,N:before.N,E:before.E,enrolled:enrolled.map(q=>q.face),minAdjacentLift,maxAdjacentLift,positivePlaneVisits},
 signedDry:{broadAabbWithTenCmReserve:true,linearFootprintSourceTexels:dryIds.length,minimumCoverG:Math.min(...dryCodes),nearestHeightCells:landIds.length,minimumHeightWordM:Math.min(...landIds.map(i=>terrain.samples[i]))},
 coOwners:{checkedBuildingAtlasParts:checkedTiles,byCategory,runways},typed:digest,routeCpuOnly:limit,mesh:{...report,drawsWhenStandalone:1,hasMap:false,changesBase:false,hasCollider:false}};
mkdirSync(out,{recursive:true});
for(const [key,value] of Object.entries(copies))writeFileSync(join(out,key+(value instanceof Float32Array?'.f32':'.u16')),Buffer.from(array(value)),{flag:'wx'});
writeFileSync(join(out,'stock-facets.json'),JSON.stringify(enrolled)+'\n',{flag:'wx'});
writeFileSync(join(out,'RECEIPT.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({receiver:receipt.receiver,groundContact:receipt.signedDry,owners:byCategory,routeCpu:limit,mesh:receipt.mesh},null,2));
