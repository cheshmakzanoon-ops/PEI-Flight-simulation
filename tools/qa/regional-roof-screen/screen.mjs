/** Backlog-only screen of genuine already shipped AEB geometry + game controls.
 * No browser, new data, network, physical accuracy or current roof claim. */
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [root,out,mode]=process.argv.slice(2), world=join(root,'public','world');
assert.ok(!mode||mode==='--include-nominations');
const rel=p=>import(pathToFileURL(join(root,'src',p)).href);
const [{SITES},{spawn,step,neutral,FIXED_STEP},{Terrain},{Cover},geo]=await Promise.all([
 rel('sim/places.ts'),rel('sim/flight.ts'),rel('sim/terrain.ts'),rel('sim/cover.ts'),rel('sim/geo.ts')]);
const h=x=>createHash('sha256').update(x).digest('hex'),v=p=>read(join(world,p)),json=p=>JSON.parse(v(p));
const terrainSpec=json('terrain.json'),tb=gunzipSync(v(terrainSpec.file));assert.equal(h(tb),terrainSpec.sha256);
const cv=json('cover.json'),cz=v(cv.file);assert.equal(h(cz),cv.compressedSha256);
const terrain=new Terrain(terrainSpec,new Int16Array(tb.buffer,tb.byteOffset,tb.length/2));const cover=new Cover(cv.width,cv.height,gunzipSync(cz));
const distance=(x,z)=>cover.legacyDistance(terrain,x,z);
const surf=(x,z)=>{const land=distance(x,z)>=0;return {land,runway:false,height:terrain.contactHeight(x,z,land)};};
const manifest=v('buildings/index.json'),build=JSON.parse(manifest),pack=v('buildings/'+build.file);assert.equal(h(pack),build.sha256);
const routeIds=['oleary-railway-low','hunter-river-trail','georgetown-low'];
const fov=Math.tan(53*Math.PI/360);
const subtract=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
const mul=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const normalize=a=>{const i=Math.hypot(...a);return a.map(x=>x/i);};
const camera=f=>{
 const s=Math.sin(f.heading),c=Math.cos(f.heading),eye=[f.x-16.8*s,f.y+4.2,f.z+16.8*c],target=[f.x+7.8*s,f.y+1.18+Math.sin(f.pitch)*4.5,f.z-7.8*c];
 const facing=normalize(subtract(target,eye)),right=[c,0,s],up=[right[2]*facing[1],right[0]*facing[2]-right[2]*facing[0],-right[0]*facing[1]].map(x=>-x);
 return {t:f.time,eye,forward:facing,right,up};
};
const cameraPoints=c=>p=>{
 const d=subtract(p,c.eye),z=mul(d,c.forward);
 if(z<=0)return undefined;
 return [600+380*mul(d,c.right)/(z*fov),380-380*mul(d,c.up)/(z*fov)];
};
const routes=[];
for(const name of routeIds){
 const site=SITES.find(s=>s.id===name);assert.ok(site);
 const f=spawn(site,surf),cams=[];
 for(let stepIndex=0;stepIndex<25*90;stepIndex++){
  step(f,neutral,surf,FIXED_STEP);if(f.status!=='flying')break;
  for(const target of [14,18,22])if(Math.abs(f.time-target)<1e-7)cams.push(camera(f));
 }
 assert.equal(cams.length,3);
 const readTiles=[];
 for(const row of build.tiles){
  const [w,s,e,n]=row.bounds;
  const a=geo.project(w,n),b=geo.project(e,s);
  if(!cams.some(c=>Math.hypot(Math.max(a.x-c.eye[0],0,c.eye[0]-b.x),Math.max(a.z-c.eye[2],0,c.eye[2]-b.z))<650))continue;
  const stream=pack.subarray(row.offset,row.offset+row.bytes);
  assert.equal(h(stream),row.sha256);readTiles.push({row,features:JSON.parse(gunzipSync(stream)).features});
 }
 const candidates=[];
 for(const {row,features} of readTiles)for(const [ordinal,f] of features.entries()){
  if(f.footprint.length<5||f.footprint.length>16||f.holes?.length||f.height<3||f.height>16||f.minHeight<1.8||f.height-f.minHeight<1.35)continue;
  // Known exact generated variants require a separate owner gate before use.
  const ring=f.footprint.map(([lon,lat])=>geo.project(lon,lat)),N=ring.length;
  const x=ring.reduce((s,p)=>s+p.x,0)/N,z=ring.reduce((s,p)=>s+p.z,0)/N;
  if(distance(x,z)<14||ring.some(q=>distance(q.x,q.z)<8))continue;
  const y=terrain.meshElevation(x,z)+.05,roof=y+f.height;
  const area=Math.abs(ring.reduce((v,p,i)=>{const q=ring[(i+1)%N];return v+(p.x-x)*(q.z-z)-(q.x-x)*(p.z-z);},0))/2;
  if(area<58||area>1800)continue;
  const staged=cams.flatMap(c=>{
   const distanceM=Math.hypot(c.eye[0]-x,c.eye[2]-z);if(distanceM<120||distanceM>650)return [];
   const m=ring.map(p=>cameraPoints(c)([p.x,roof,p.z]));if(m.some(p=>!p||p[0]<16||p[0]>1184||p[1]<16||p[1]>744))return [];
   const area= Math.abs(m.reduce((v,p,i)=>{const q=m[(i+1)%N];return v+p[0]*q[1]-q[0]*p[1];},0))/2;
   return area<14?[]:[{simSeconds:Math.round(c.t),approxRoofPixelArea:+area.toFixed(2),estimatedHorizontalDistanceM:+distanceM.toFixed(2)}];
  });
  if(staged.length>=2){
   candidates.push({tile:row.id,ordinal,sourceRowSha256:h(JSON.stringify(f)),tileSha256:row.sha256,
    massingHorizontalAreaM2:+area.toFixed(2),outlineVertices:N,aebRoofRangeM:[f.minHeight,f.height],estimatedScreenStages:staged});
  }
 }
 candidates.sort((a,b)=>Math.min(...b.estimatedScreenStages.map(p=>p.approxRoofPixelArea))-Math.min(...a.estimatedScreenStages.map(p=>p.approxRoofPixelArea)));
 routes.push({route:name,county:site.region,verifiedLeafReads:readTiles.length,screenedRows:readTiles.reduce((a,b)=>a+b.features.length,0),
  nominationCount:candidates.length,firstEight:candidates.slice(0,8),
  ...(mode==='--include-nominations'?{nominations:candidates}:{})});
}
write(out,JSON.stringify({meaning:'Inland clear candidate AEB profiles using fixed-step simulator positions. No proof stock meshes are flat, roofs are survey-qualifiable, or anything is visible (no native camera, occlusion or lighting). Verify exact roof and official licence/source/held samples before implementation.',
 atlasSHA:build.sha256,shapeIndexSHA:h(manifest),terrainSHA:terrainSpec.sha256,coverSHA:h(cz),routes},null,2)+'\n');
for(const r of routes)console.log(r.route,r.nominationCount,r.firstEight.slice(0,3).map(v=>[v.tile,v.ordinal,v.aebRoofRangeM,v.estimatedScreenStages.map(x=>x.approxRoofPixelArea)]));
