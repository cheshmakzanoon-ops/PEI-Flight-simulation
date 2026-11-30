/** Fixed source-only panel witnesses, not a visual owner census or a live install. */
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {gunzipSync as gzip} from 'node:zlib';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {makeLane,oldWall,ROLE,forkSources} from './facade.ts';

const [app,source]=process.argv.slice(2), load=p=>import(pathToFileURL(resolve(app,p)));
const H=b=>createHash('sha256').update(b).digest('hex'), input=read(source);
assert.equal(H(input),'8c39b168b5c908c21b71e00d4518851e00bfeb466cc880d6da7d9822bafa2481');
assert.equal(H(read(resolve(app,'src/render/buildings.ts'))),'d7437c1992c6eb48aa20db1991a23f9fd1f6500bbccb747dc598ebecba8809a5');

const {rows,sourceAEB,sourceODbL}=JSON.parse(input);
const [T,{Terrain},{Buildings},{HOME_FORMS},{TOWN_WALL_CORE_AREAS}]=await Promise.all(
 ['node_modules/three/build/three.module.js','src/sim/terrain.ts','src/render/buildings.ts',
  'src/render/home-envelopes.generated.ts','src/render/town-wall-optics.ts'].map(load));
const rw=f=>read(resolve(app,'public/world/',f)),js=f=>JSON.parse(rw(f));
const atlas=js('buildings/index.json'),t=js('terrain.json'),g=gzip(rw(t.file)),wire=rw('buildings/'+atlas.file);
assert.equal(H(wire),sourceAEB);assert.equal(H(g),t.sha256);
assert.equal(rows.length,852);assert(Object.values(ROLE).length===5);
const homeKeys=new Set(Object.entries(HOME_FORMS).flatMap(([tile,rows])=>rows.map(r=>tile+'/'+r[0])));
assert.equal(homeKeys.size,928);assert(rows.every(r=>!homeKeys.has(r.tile+'/'+r.ordinal)));
const terrain=new Terrain(t,new Int16Array(g.buffer,g.byteOffset,g.byteLength/2));
const scene=new T.Scene();scene.environment=new T.Texture();
const build=new Buildings(scene,terrain,atlas.tiles,undefined,atlas.sha256,
 undefined,undefined,undefined,undefined,false,undefined,undefined,false,undefined,undefined,undefined,undefined,undefined,
 {panorama:scene.environment,gain:{value:1},mode:'core',areas:TOWN_WALL_CORE_AREAS});
build.enableSummersideRoofCohort();
const get=(id)=>{const a=atlas.tiles.find(t=>t.id===id);const b=wire.subarray(a.offset,a.offset+a.bytes);
 return {tile:build.tiles.find(t=>t.id===id),sha:H(b),features:JSON.parse(gzip(b)).features};};
const vals=(a,start,n)=>Array.from(a.subarray(start,start+n));
const sourceKey=r=>r.tile+'/'+r.ordinal;
const roleSamples={};
for(const kind of Object.keys(ROLE)){
 let examined=0;
 const candidates=rows.filter(r=>r.kind===kind).sort((a,b)=>a.areaM2-b.areaM2||a.tile.localeCompare(b.tile)||a.ordinal-b.ordinal);
 const median=candidates[Math.floor(candidates.length/2)].areaM2;
 const checks=candidates.slice().sort((a,b)=>Math.abs(a.areaM2-median)-Math.abs(b.areaM2-median)||a.tile.localeCompare(b.tile)||a.ordinal-b.ordinal);
 for(const r of checks){
  const {tile,sha,features}=get(r.tile),f=features[r.ordinal];
  examined++;
  assert.equal(sha,r.wire);
  if(f.holes?.length||!f.footprint||f.footprint.length<3)continue;
  const mesh=build.generate(features,tile,false,r.ordinal,false,undefined,
    tile.id==='q032001'||tile.id==='q03200300');
  try{
   const g=mesh.geometry;
   const get=(k)=>g.getAttribute(k)?.array;
   const a={P:get('position'),uv:get('uv'),roof:get('topFlag'),facade:get('facadeStyle'),town:get('townWallFit')};
   const [start,end]=mesh.userData.beaconTriangles??[];
   if(!Number.isInteger(start)||end<start+f.footprint.length*6||mesh.material!==build.mat)continue;
   const V=mesh.material.vertexShader,F=mesh.material.fragmentShader,p=forkSources(V,F,{V,F});
   assert(p);
   assert.equal(forkSources(V,F+'\n',{V,F}),undefined);
   const before=[a.P,a.uv,a.roof,a.facade].map(v=>H(Buffer.from(v.buffer,v.byteOffset,v.byteLength)));
   const walls=f.footprint.map((_,edge)=>({start:start+6*edge,edge}));
   const lanes=makeLane(a,[{key:sourceKey(r),kind,walls,pureStockOnly:true,completeExterior:true}]);
   if(!lanes)continue;
   assert.deepEqual(before,[a.P,a.uv,a.roof,a.facade].map(v=>H(Buffer.from(v.buffer,v.byteOffset,v.byteLength))));
   const lane=lanes.attribute.array;
   const picked=walls.map(w=>({...w,shape:oldWall(a,w.start),packed:vals(lane,w.start*4,4)}))
     .filter(w=>w.packed[3]>0).sort((a,b)=>b.shape.width-a.shape.width||a.edge-b.edge)[0];
   if(!picked)continue;
   const t=picked.start;
   roleSamples[kind]={key:sourceKey(r),examined,areaMedian:median,area:r.areaM2,wire:sha,
    vertices:mesh.geometry.getAttribute('position').count,span:[t,t+6],rowSpan:[start,end],
    W:picked.shape.width,heightAboveDatum:picked.packed[1]*.0125,style:picked.packed,edge:picked.edge,
    y0:a.P[t*3+1],y1:a.P[(t+5)*3+1],e0:a.P[(t+1)*3+1],e1:a.P[(t+2)*3+1],
    oldTint:vals(get('color'),t*3,3),
    sha:{position:before[0],uv:before[1],roof:before[2],facade:before[3],vs:H(V),fs:H(F)},changedWalls:lanes.walls};
   break;
  }finally{mesh.geometry.dispose();}
 }
 assert(roleSamples[kind],kind+' has no source case');
}
console.log(JSON.stringify({scope:'exact CPU original emitter panel input; no native owner, visual or other family capacity',
 cutoff:'nearest footprint-area median with strict ordinary closed source wall ABI; then choose the widest eligible side, no tuning',
 sourceAEB,sourceODbL,old928Disjoint:true,roleSamples},null,2));
