import fs from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {gunzipSync as gun} from 'node:zlib';
const [home,directory,out,planFile]=process.argv.slice(2), base=pathToFileURL(home+'/src/').href;
const plan=planFile?JSON.parse(fs.readFileSync(planFile)):undefined;
if(planFile)assert.ok(plan&&typeof plan==='object'&&!Array.isArray(plan),'expected an archived plan object');
registerHooks({load(u,c,next){const r=next(u,c);return u.startsWith(base)&&r.source?{...r,source:Buffer.from(r.source).toString()
 .replace('export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);','export const METRES_PER_LON = 76762.59317717305;')
 .replaceAll('import.meta.env.BASE_URL',"'/offline-preflight/'")}:r;}});
const a=(p)=>import(pathToFileURL(join(home,'src',p)).href);
const requ=createRequire(join(home,'package.json')), [T,{Buildings},{Terrain},{Cover},{SITES},{spawn,step,neutral,FIXED_STEP},geo,registry,form,farms,tones,fit]=await Promise.all([
 import(pathToFileURL(requ.resolve('three').replace(/three\.cjs$/,'three.module.js')).href),a('render/buildings.ts'),a('sim/terrain.ts'),a('sim/cover.ts'),
 a('sim/places.ts'),a('sim/flight.ts'),a('sim/geo.ts'),a('render/neutral-roofs.generated.ts'),a('render/home-envelopes.generated.ts'),
 a('render/farm-shells.generated.ts'),a('render/roof-tone.generated.ts'),a('sim/fitted-roofs.ts')]);
const h=bytes=>createHash('sha256').update(bytes).digest('hex'), by=(at)=>Buffer.from(at.array.buffer,at.array.byteOffset,at.array.byteLength);
const data=(path)=>fs.readFileSync(join(home,'public','world',path)), json=(path)=>JSON.parse(data(path));
const t=json('terrain.json'), d=gun(data(t.file));assert.equal(h(d),t.sha256);
const terrain=new Terrain(t,new Int16Array(d.buffer,d.byteOffset,d.length/2));
const cv=json('cover.json'), C=data(cv.file);assert.equal(h(C),cv.compressedSha256);const cover=new Cover(cv.width,cv.height,gun(C));
const surface=(x,z)=>{const land=cover.legacyDistance(terrain,x,z)>=0;return {land,runway:false,height:terrain.contactHeight(x,z,land)};};
const ixf=data('buildings/index.json'), ix=JSON.parse(ixf), pack=data('buildings/'+ix.file);assert.equal(h(pack),ix.sha256);
const screenBytes=fs.readFileSync(join(directory,'screen.json'));
const prevBytes=plan?undefined:fs.readFileSync(join(directory,'actual-old-roof-shapes.json'));
const screen=JSON.parse(screenBytes),prev=prevBytes?JSON.parse(prevBytes):undefined;
if(prev)assert.equal(h(screenBytes),prev.screenSHA);
assert.equal(h(ixf),screen.shapeIndexSHA);
assert.equal(ix.sha256,screen.atlasSHA);assert.equal(h(C),screen.coverSHA);assert.equal(h(d),screen.terrainSHA);
const groups={
 'q20213':{selected:[124,180],checks:[124,180,154,150],bespoke:{26:'Standard roof tone',47:'Standard measured compound near roof',150:'legacy optional warehouse',192:'Standard industrial',431:'Standard station',256:'identified stock guard, not the station'}},
 'q03132':{selected:[217,24],checks:[217,24],bespoke:{}},
 'q11220':{selected:[148,130],checks:[148,130,127,152,28,84],bespoke:{31:'Standard Georgetown school walls',67:'courthouse parked',106:'terminal plant detached',137:'two detached roof cores held',182:'Inn at Spry Point/Kent stock owner held; no identity inferred here',203:'St David’s authenticated',338:'Transit Shed A detached'}}};
function archivedCameras(route){
 if(!plan)return;
 assert.equal(plan.schema,'regional-roof-archived-triage-v1');
 assert.equal(plan.route,route);
 // Only a known source adapter may mint ordinary ownership. An arbitrary
 // route label does not imply that its runtime owner bank was reproduced.
 assert.equal(route,'oleary-railway-low');
 assert.equal(plan.tile,'q20213');
 assert.ok(typeof plan.receipt==='string'&&/^docs\/qa\/regional-roof-screen\/[a-z0-9-]+\.json$/.test(plan.receipt));
 assert.ok(Number.isInteger(plan.maxCandidates)&&plan.maxCandidates>=1&&plan.maxCandidates<=32);
 assert.equal(plan.receiptSha256,'ee9e971585cc9f787d29ab345550be62ab1cb8017ffb8fbc6d1617ce0d3533a6');
 assert.equal(h(screenBytes),'63afc99931d6a0df50dedab2a2c49071821c192dd231d51e8a9625f4fbcd9aa3');
 const raw=fs.readFileSync(join(home,plan.receipt));
 assert.equal(h(raw),plan.receiptSha256);
 const {receipt}=JSON.parse(raw);
 assert.ok(receipt.pass&&receipt.errors.length===0&&receipt.dispatch.route===route&&receipt.dispatch.view===0);
 assert.equal(receipt.frames.length,2);
 const cameras=new Map(),times=[];
 for(const [i,frame]of receipt.frames.entries()){
  assert.equal(frame.route,route);assert.ok(frame.exactRestore&&frame.exactPose.status==='flying');
  assert.equal(frame.seal.match,true);assert.equal(frame.seal.P,plan.ordinaryWholePositionSha256);
  assert.equal(frame.seal.top,'3bbcfea6d2ef1f8043cdc5297f10eb604aefd32347b17162a49ef1291572040b');
  for(const ar of [frame.eye,frame.projection])assert.ok(Array.isArray(ar)&&ar.length===16&&ar.every(Number.isFinite));
  assert.ok(frame.camera.length===3&&frame.camera.every(Number.isFinite));
  const cam=new T.PerspectiveCamera(53,1200/760,.08,350000);
  cam.matrixWorldInverse.fromArray(frame.eye);cam.matrixWorld.copy(cam.matrixWorldInverse).invert();
  cam.position.fromArray(frame.camera);
  assert.ok(cam.position.distanceTo(new T.Vector3().setFromMatrixPosition(cam.matrixWorld))<.001);
  assert.ok(cam.projectionMatrix.elements.every((v,j)=>Math.abs(v-frame.projection[j])<1e-9));
  cam.projectionMatrix.fromArray(frame.projection);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cameras.set(i,cam);times.push(frame.exactPose.time);
 }
 assert.ok(times[1]>times[0]);
 return {cameras,stages:times.map((_,i)=>({simSeconds:i})),times,receiptSHA:h(raw)};
}
const sq=x=>x*x, v=(x,y,z)=>new T.Vector3(x,y,z);
function pol(f){return f.footprint.map(([u,w])=>{const p=geo.project(u,w);return [p.x,p.z];});}
function dp(p,a,b){const [x,y]=p,[ux,uy]=a,[vx,vy]=b,dx=vx-ux,dy=vy-uy,n=Math.hypot(dx,dy);
 const s=n?Math.max(0,Math.min(1,((x-ux)*dx+(y-uy)*dy)/(n*n))):0;
 return Math.hypot(x-ux-s*dx,y-uy-s*dy);}
function edges(P){return P.map((p,i)=>[p,P[(i+1)%P.length]]);}
function inPoly([x,y],P){let found=false;for(const [[a,b],[c,d]]of edges(P)){if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))found=!found;}return found;}
const side=([a,b],[c,d],[e,f])=>(c-a)*(f-b)-(d-b)*(e-a);
function gap(P,Q){
 if(P.some(p=>inPoly(p,Q))||Q.some(q=>inPoly(q,P)))return 0;
 const a=edges(P), b=edges(Q);
 if(a.some(([u,v])=>b.some(([x,y])=>side(u,v,x)*side(u,v,y)<0&&side(x,y,u)*side(x,y,v)<0)))return 0;
 return Math.min(...P.flatMap(p=>b.map(([u,v])=>dp(p,u,v))),...Q.flatMap(q=>a.map(([u,v])=>dp(q,u,v))));
}
const readT=(tile)=>{const zip=pack.subarray(tile.offset,tile.offset+tile.bytes);assert.equal(h(zip),tile.sha256);
 const a=JSON.parse(gun(zip)).features;assert.equal(a.length,tile.count);return a;};
function approxStages(route){
 const s=SITES.find(s=>s.id===route);assert.ok(s);const f=spawn(s,surface), results=new Map();
 const pose=()=>{const fw=v(Math.sin(f.heading),0,-Math.cos(f.heading));
  const eye=v(f.x,f.y+4.2,f.z).addScaledVector(fw,-16.8), tr=v(f.x,f.y+1.18+Math.sin(f.pitch)*4.5,f.z).addScaledVector(fw,7.8);
  eye.y=Math.max(eye.y,surface(eye.x,eye.z).height+.58);return [eye,tr];};
 const [eye,aim]=pose();
 for(let j=0;j<22*90;j++){
  step(f,neutral,surface,FIXED_STEP);assert.equal(f.status,'flying');
  const [e,a]=pose();eye.lerp(e,1-Math.exp(-FIXED_STEP*7));aim.lerp(a,1-Math.exp(-FIXED_STEP*10));
  const second=Math.round(f.time);
  if(Math.abs(second-f.time)<1e-7&&[14,18,22].includes(second)){
   const cam=new T.PerspectiveCamera(53,1200/760,.08,350000);cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld(true);
   results.set(second,cam);
  }
 }
 return results;
}
const stockable=(rows,tile,sourceOrdinal,ordinary=false)=>{
 const b=new Buildings(new T.Scene(),terrain,[tile],{read:async()=>{throw Error('offline audit only')}},ix.sha256);
 if(ordinary&&tile.id==='q20213'){b.enableOlearyAccessRoof();b.enableOlearyCompoundRoofs();}
 const m=b.generate(rows,b.tiles[0],false,sourceOrdinal,false,ordinary?tile.sha256:undefined);
 m.updateMatrixWorld(true); return m;
};
const attrs=(m,start,end)=>Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,at])=>{
 const a=at.array, b=a.subarray(start*at.itemSize,end*at.itemSize);return [k,h(Buffer.from(b.buffer,b.byteOffset,b.byteLength))];}));
const sampleWeights=[[1/3,1/3,1/3],[2/3,1/6,1/6],[1/6,2/3,1/6],[1/6,1/6,2/3]];
const world=(owner,i)=>new T.Vector3().fromBufferAttribute(owner.geometry.attributes.position,i).applyMatrix4(owner.matrixWorld);
function samples(m,range,cams,nativePublic){
 const role=m.geometry.attributes.topFlag; const results=[];
 for(const sl of nativePublic){
  const cam=cams.get(sl.simSeconds); assert.ok(cam);
  let count=0, stockMeshClear=0, terrainSampleClear=0,totalArea=0, clearArea=0, screenInside=0;
  for(let j=range[0];j<range[1];j+=3){
   if(role.getX(j)!==1)continue;assert.equal(role.getX(j+1),1);assert.equal(role.getX(j+2),1);
   const p=[world(m,j),world(m,j+1),world(m,j+2)], N=p.map(s=>s.clone().project(cam));
   const area=Math.abs((N[1].x-N[0].x)*(N[2].y-N[0].y)-(N[2].x-N[0].x)*(N[1].y-N[0].y))*600*380*.5;
   totalArea+=area;
   for(const w of sampleWeights){
    count++;const q=v(0,0,0);for(let j=0;j<3;j++)q.addScaledVector(p[j],w[j]);
    const screen=q.clone().project(cam); if(Math.abs(screen.x)>1||Math.abs(screen.y)>1||Math.abs(screen.z)>1)continue;
    screenInside++;
    const delta=q.clone().sub(cam.position),dist=delta.length(), f=delta.clone().multiplyScalar(1/dist);
    const near=new T.Raycaster(cam.position,f,.08,dist+.003).intersectObject(m,false)[0];
    if(!near||near.distance<dist-.003||near.faceIndex!==j/3)continue; stockMeshClear++;
    let clear=true; for(let dx=4;dx<dist-2;dx+=2){
     const {x,y,z}=cam.position.clone().addScaledVector(f,dx);
     if(terrain.meshElevation(x,z)>y-.2){clear=false;break;}
    }
    if(clear){terrainSampleClear++;clearArea+=area/4;}
   }
  }
  results.push({approxSimSeconds:sl.simSeconds,sameStockTileRoofRays:count,screenInside,stableStockSelfAndPeerRayHits:stockMeshClear,
   raysAlsoClearCoarseInterpolatedTerrain:terrainSampleClear,unclippedProjectedTriangleAreaPx2:+totalArea.toFixed(4),fourRayAreaWeightedSampleProxyPx2:+clearArea.toFixed(4)});
 }
 return results;
}
const audited=[];
for(const route of screen.routes.filter(r=>!plan||r.route===plan.route)){
 const tile=ix.tiles.find(t=>t.id===(plan?.tile??route.firstEight[0].tile));assert.ok(tile);
 if(plan)assert.equal(tile.sha256,plan.tileSha256);
 const rows=readT(tile), group=groups[tile.id], oldRegistries={
  tone:tones.ROOF_TONES[tile.id]?.map(a=>a[0])??[],
  neutral:registry.NEUTRAL_ROWS[tile.id]?.map(a=>a[0])??[],
  home:form.HOME_FORMS[tile.id]?.map(a=>a[0])??[],
  farm:farms.FARM_PROFILES[tile.id]?.map(a=>a[0])??[],
  fitted:rows.flatMap((f,i)=>{
   const p=pol(f), c=p.reduce(([x,z],[a,b])=>[x+a/p.length,z+b/p.length],[0,0]);
   return fit.lookupRoofFit(tile.id,f.footprint,{x:c[0],z:c[1]})?[i]:[];
  }),
  knownSpecial:group.bespoke};
 // Inboard facade owners share this exact tile. Their top geometry may be
 // stock today, but a new roof would still need a separate coexistence check.
 const archivedNamedOwners=plan?{108:'Standard retained inboard facade',396:'Standard retained inboard facade'}:undefined;
 const all=[...new Set([...oldRegistries.tone,...oldRegistries.neutral,...oldRegistries.home,...oldRegistries.farm,...oldRegistries.fitted,
  ...Object.keys(group.bespoke).map(Number),...Object.keys(archivedNamedOwners??{}).map(Number)])];
 const nearest=(i)=>{
  const P=pol(rows[i]);return all.filter(x=>i!==x).map(x=>[x,gap(P,pol(rows[x]))]).sort((a,b)=>a[1]-b[1]).slice(0,4).map(([x,m])=>[x,+m.toFixed(4)]);};
 const archive=archivedCameras(route.route);
 const cam=archive?.cameras??approxStages(route.route);
 const available=plan?route.nominations:route.firstEight;
 assert.ok(Array.isArray(available));
 const batch=plan?available.filter(q=>q.tile===tile.id&&!all.includes(q.ordinal)&&!group.selected.includes(q.ordinal))
  .slice(0,plan.maxCandidates).map(q=>q.ordinal):group.checks;
 const detail=[];
 for(const i of batch){
  const f=rows[i], n=available.find(q=>q.tile===tile.id&&q.ordinal===i), raw=prev?.roofRows.find(q=>q.tile===tile.id&&q.ordinal===i);
  assert.equal(h(JSON.stringify(f)),n.sourceRowSha256);assert.equal(n.tileSha256,tile.sha256);
  if(!plan)assert.ok(raw&&raw.flatBeforeSpecialRouteMedia);
  const original=stockable(rows,tile,i), composed=stockable(rows,tile,i,true), R=original.userData.beaconTriangles, S=composed.userData.beaconTriangles;
  if(raw){assert.deepEqual(R,raw.targetSpan);assert.equal(h(by(original.geometry.attributes.position)),raw.runSHA);}
  if(plan){
   assert.ok(R&&S&&R.every(x=>x%3===0)&&S.every(x=>x%3===0));
   assert.equal(h(by(composed.geometry.attributes.position)),plan.ordinaryWholePositionSha256);
   assert.equal(h(by(composed.geometry.attributes.topFlag)),'3bbcfea6d2ef1f8043cdc5297f10eb604aefd32347b17162a49ef1291572040b');
   const a=composed.geometry.attributes.position,flag=composed.geometry.attributes.topFlag,ys=[];
   for(let i=S[0];i<S[1];++i)if(flag.getX(i)===1)ys.push(a.getY(i));
   if(ys.length<3||Math.min(...ys)!==Math.max(...ys)){
    original.geometry.dispose();composed.geometry.dispose();
    continue;
   }
  }
  const a=attrs(original,...R); assert.deepEqual(a,attrs(composed,...S));
  const center=f.footprint.reduce(([u,w],[x,y])=>[u+x/f.footprint.length,w+y/f.footprint.length],[0,0]);
  detail.push({ordinal:i,abstractGameCenterLonLat:center.map(m=>+m.toFixed(8)),nominatedAreaM2:n.massingHorizontalAreaM2,exactRecordSHA256:n.sourceRowSha256,
   ordinaryTargetSpanBeforeForeignArt:S,originalBaselineSpan:R,ordinaryFullPositionSHA256:h(by(composed.geometry.attributes.position)),allSixOwnedAttrsIdentical:a,
   localStockSuite:{olearyAccessRoof:!!composed.userData.olearyAccessRoofTone},isRegisteredSpecialOrProfile:all.includes(i),nearestProtectedPlanGapGameM:nearest(i),
   offlineOmissionAwareBuildingAndCoarseTerrainRays:samples(composed,S,cam,archive?.stages??n.estimatedScreenStages)
    .map((s,i)=>archive?{...s,approxSimSeconds:undefined,archivedActualEyeSeconds:archive.times[i]}:s)});
  original.geometry.dispose();composed.geometry.dispose();
 }
 if(plan)detail.sort((a,b)=>Math.min(...b.offlineOmissionAwareBuildingAndCoarseTerrainRays.map(z=>z.fourRayAreaWeightedSampleProxyPx2))-
   Math.min(...a.offlineOmissionAwareBuildingAndCoarseTerrainRays.map(z=>z.fourRayAreaWeightedSampleProxyPx2))||a.ordinal-b.ordinal);
 const recommendedGroupsFootprintSeparation=plan?undefined:gap(...group.selected.map(i=>pol(rows[i])));
 audited.push({route:route.route,county:route.county,tile:tile.id,atlasChunkSHA256:tile.sha256,rankCount:route.nominationCount,
  requestedGroup:plan?batch:group.selected,selectedFootprintsPlanMinimumGapGameM:recommendedGroupsFootprintSeparation,
  archivedActualEyeReceiptSHA256:archive?.receiptSHA,archivedNamedOwners,registries:oldRegistries,detail});
}
if(plan)assert.equal(audited.length,1);
const payload={scope:plan?'CPU shortlist only. Actual archived camera matrices and signed emitted stock from one route; projected same-Q and coarse model terrain area only. No current native visibility, measured roof discrepancy, receipt of LiDAR, or artwork approval.': 'No native GPU, imagery, actual visibilities, improved art, new record or real roof claim. Replayed stock Three r187 generated draws + OLeary compound/tone emitters offline. Ordinary camera approximated at 90Hz with documented lag and neutral input, not actual RAF. Rays test only same signed building tile and coarse game height, not native World triangulation/depth, aircraft/trees or externally-authored actors. These are candidates for strictly frozen stock-only optical verification.',
 pinned:[h(screenBytes),...(prevBytes?[h(prevBytes)]:[]),h(ixf),ix.sha256],audited};
fs.writeFileSync(out,JSON.stringify(payload,null,2)+'\n');
for(const g of audited){
 console.log(g.tile,g.selectedFootprintsPlanMinimumGapGameM,g.registries);
 for(const a of g.detail)console.log(a.ordinal,a.originalBaselineSpan,a.ordinaryTargetSpanBeforeForeignArt,a.nearestProtectedPlanGapGameM,a.offlineOmissionAwareBuildingAndCoarseTerrainRays);
}
