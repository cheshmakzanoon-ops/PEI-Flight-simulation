/** Repeatable bounded source check, zero remote survey/imagery reads. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {registerHooks} from 'node:module';
import * as T from 'three';
const root=resolve(process.argv[2]);
const sha=b=>createHash('sha256').update(typeof b==='string'?b:Buffer.from(b.buffer,b.byteOffset,b.byteLength)).digest('hex');
const f=p=>readFileSync(resolve(root,p)),j=p=>JSON.parse(f(p));
const origin=pathToFileURL(resolve(root,'src')+'/').href;
const hook=registerHooks({load(u,c,next){
 const out=next(u,c);return u.startsWith(origin)&&u.endsWith('.ts')&&out.source?
  {...out,source:"import.meta.env={BASE_URL:'/fixture/'};\n"+Buffer.from(out.source).toString()}:out;
}});
const imp=(p)=>import(pathToFileURL(resolve(root,'src',p)));
const [{project},{Terrain},{Cover},{World},{WORLD_COLS,WORLD_ROWS,loadCoastalSurveys},{loadHarbourCover}]=await Promise.all([
 'sim/geo.ts','sim/terrain.ts','sim/cover.ts','render/world.ts','sim/coastal-terrain.ts','sim/harbour-cover.ts'].map(imp));
hook.deregister();
const path='public/world/',tm=j(path+'terrain.json'),cm=j(path+'cover.json'),
 height=Uint8Array.from(gunzipSync(f(path+tm.file))),coverRaw=Uint8Array.from(gunzipSync(f(path+cm.file)));
const intakeFile='docs/qa/coastal-terrain-intake-190.json',reliefFile='docs/qa/coastal-adaptive-scope.json',
 intake=j(intakeFile),relief=j(reliefFile),sites=j('docs/qa/coastal-terrain-intake-sites.json');
assert.equal(tm.verticalDatum,'CGVD2013');
assert.equal(sha(height),intake.pins.terrain);assert.equal(sha(coverRaw),intake.pins.cover);
const here=intake.regional['cape-egmont'],support=relief.byAnchor['cape-egmont'];
assert.equal(here.owner,'4-13');assert(support.id===here.owner&&!support.surveyAlreadyOwns&&!support.seedAvailable);
const local='http://fixture.invalid/world/';
const fetcher=async url=>{try{return new Response(f('public'+new URL(url).pathname));}
 catch{return new Response(null,{status:404});}};
const [coastal,harbour]=await Promise.all([loadCoastalSurveys(local,fetcher),loadHarbourCover(local,fetcher)]);
assert(coastal.length>=2&&harbour);
const terrain=new Terrain(tm,new Int16Array(height.buffer),coastal),
 cover=new Cover(cm.width,cm.height,coverRaw,harbour,sha(f(path+cm.file)),undefined,undefined,sha(coverRaw));
assert(!terrain.surveyGrids.some(g=>g.spec.tileX===4&&g.spec.tileZ===13));
const W=World.prototype,poly=j('tools/art/cape-egmont-detached/proof/siting-cpu.json');
const atlas=f(path+'buildings/index.json');
assert.equal(sha(atlas),poly.authority.indexSHA);
const item=JSON.parse(atlas).tiles.find(o=>o.id==='q0230');
assert.deepEqual(item,poly.authority.archive);
const raw=f(path+'buildings/tiles.pack').subarray(item.offset,item.offset+item.bytes);
assert.equal(sha(raw),poly.authority.wireSHA);
const row=JSON.parse(gunzipSync(raw)).features[258];
assert.equal(sha(JSON.stringify(row)),poly.authority.recordSHA);
const ccg=poly.authority.wgs84PublishedPoint,[lon,lat]=ccg,registered=project(lon,lat);
const prev=sites.find(o=>o.id==='cape-egmont'),archive=project(prev.lon,prev.lat),X=archive.x,Z=archive.z;
const contour=row.footprint.map(p=>project(...p));
function edgeSign(p){
 let inside=false,near=Infinity;
 for(const [i,a] of contour.entries()){
  const b=contour[(i+1)%contour.length],ux=b.x-a.x,uz=b.z-a.z,dx=p.x-a.x,dz=p.z-a.z;
  if((a.z>p.z)!==(b.z>p.z)&&a.x+ux*(p.z-a.z)/uz>p.x)inside=!inside;
  const t=Math.max(0,Math.min(1,(dx*ux+dz*uz)/(ux*ux+uz*uz)));
  near=Math.min(near,Math.hypot(dx-t*ux,dz-t*uz));
 }
 return near*(inside?-1:1);
}
const d=.05/3600,corners=[];
for(const dx of [-d,d])for(const dz of [-d,d])corners.push(edgeSign(project(lon+dx,lat+dz)));
assert(corners.some(d=>d>0)&&corners.some(d=>d<0)); // precision alone doesn't keep it within eaves
const w=(terrain.right-terrain.left)/WORLD_COLS,h=(terrain.bottom-terrain.top)/WORLD_ROWS,
 i=Math.floor((X-terrain.left)/w),z=Math.floor((Z-terrain.top)/h);
assert.deepEqual([i,z],[4,13]);
const x0=terrain.left+i*w,z0=terrain.top+z*h, near=[X-8,Z-8,X+8,Z+8];
const distinctRim=Math.min(near[0]-x0,x0+w-near[2],near[1]-z0,z0+h-near[3]);
assert(distinctRim>50);
const world=Object.assign(Object.create(W),{terrain,cover,pondMeshes:[],grades:new Map,byId:new Map,reliefActive:new Set,mat:new T.MeshBasicMaterial()});
function clip(list,i,sign,edge){
 const out=[];
 for(const [k,a] of list.entries()){
  const b=list[(k+1)%list.length],p=sign*(a[i]-edge),q=sign*(b[i]-edge);
  if(p>=0)out.push(a);
  if((p>=0)!==(q>=0))out.push(a.map((x,j)=>x+(b[j]-x)*p/(p-q)));
 }
 return out;
}
function exactRange(mesh){
 const g=mesh.geometry,P=g.attributes.position,E=g.index.array,s=[];
 for(let k=0;k<E.length;k+=3){
  let pts=Array.from(E.subarray(k,k+3),q=>[P.getX(q)+mesh.position.x,P.getY(q)+mesh.position.y,P.getZ(q)+mesh.position.z]);
  for(const [i,o,j] of [[0,1,0],[2,1,1],[0,-1,2],[2,-1,3]]){
   if(!pts.length)break;
   pts=clip(pts,i,o,near[j]);
  }
  if(pts.length>=3)s.push(pts);
 }
 const Y=s.flat().map(p=>p[1]);
 return {faces:s.length,interval:[Math.min(...Y),Math.max(...Y)]};
}
const checks=[],cross=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,180);
for(const lod of [56,112]){
 const q=world.patch(x0,z0,w,h,lod);q.updateMatrixWorld();
 world.byId.set('4-13',{x0,z0,w,d:h,i,j:z,id:'4-13',lod,fine:q});
 let gap=0;const signed=[],physics=[];
 for(let az=-6;az<=6;az+=2)for(let ax=-6;ax<=6;ax+=2){
  cross.ray.origin.set(X+ax,100,Z+az);
  const ray=cross.intersectObject(q,false)[0],v=world.visualGroundHeight(X+ax,Z+az),s=world.surface(X+ax,Z+az);
  assert(s.land&&ray);gap=Math.max(gap,Math.abs(v-ray.point.y));
  signed.push(cover.distance(terrain,X+ax,Z+az));physics.push(s.height);
 }
 assert(gap<.0001);
 checks.push({lod,fullP:sha(q.geometry.attributes.position.array),fullE:sha(q.geometry.index.array),
  continuousSubmittedY:exactRange(q),meshRayChecks:49,maxRayVersusVisual:gap,
  sampledStockCover:[Math.min(...signed),Math.max(...signed)],sampledStockPhysics:[Math.min(...physics),Math.max(...physics)]});
}
const n=here.bands['within 8m of anchor'];assert.equal(n.n,49);
const result={decision:'HOLD: no post-relocation wall/rim azimuth, independent footing or signed current local scene receiver.',
 sources:{officialAid:'https://notmar.gc.ca/publications/list-lights/atl/atl942-en',
  outlineDefinition:'https://download-telecharger.services.geo.ca/pub/nrcan_rncan/extraction/auto_building/pdf/AutoExtractBuilding_en_Specifications.pdf',
  archiveNear1mBareEarth:{path:intakeFile,sha:sha(f(intakeFile)),source:'NRCan HRDEM 1m mosaic; capture date not assigned per pixel.',
   pixelWindowDigest:here.nativeWindowHash,availableOnlyAsPreviousSummary:true,n:n.n,
   minMedianMaxCGVD2013:[n.sourceNativeM[0],n.sourceNativeM[2],n.sourceNativeM.at(-1)],
   minMedianMaxNativeMinusArchivedRenderLiftAligned:[n.nativeMinusRenderedM[0],n.nativeMinusRenderedM[2],n.nativeMinusRenderedM.at(-1)]},
  optionalSignedRelief:{path:reliefFile,sha:sha(f(reliefFile)),...support},q0230Owner:poly.authority.wireSHA,
  stockTerrainCGVD2013:sha(height),stockCover:sha(coverRaw),newRawSurveyReads:0},
 eave:{outlineOnlyNotFoundation:true,roundedAidPointSignedEaveDistanceM:edgeSign(registered),
  fourSignedEaveDistancesForTenthsSecondHalfStepBoxM:corners,
  publishedPrecisionSensitivityNotPositionErrorModel:true,
  previous1mArchiveAnchorDistanceToLightM:Math.hypot(X-registered.x,Z-registered.z),
  previous1mArchiveAnchorDistanceToStockRoofCentreM:Math.hypot(X-poly.site.oldShape.centre[0],Z-poly.site.oldShape.centre[1]),
  stockRoofGameAreaM2:poly.site.oldShape.area,unplacedModelBaseM2:poly.site.detachedOuterBodyBase.area,
  minIfForcedPlanAreaOutsideM2:poly.site.detachedOuterBodyBase.area-poly.site.oldShape.area},
 ownOriginalTerrain:{analysisBox:'closed +/-8 m around published old source anchor, no possible near-rim stitches',
  marginToTileRimM:distinctRim,tile:'4-13',checks},
 limits:['Live N112/N56 rays are not checked in EGL or a browser: exact original CPU World meshes only.',
  'Elevation difference is not a constant datum correction and cannot establish eave height, angle, wall or access.',
  'No independent provincial signed footprint was delivered from the bounded service attempt; no conclusion from failure or absence.'],
};
console.log(JSON.stringify(result,null,2));
