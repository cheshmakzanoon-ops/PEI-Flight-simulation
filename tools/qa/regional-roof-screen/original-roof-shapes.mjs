// Exact stock three-mesh emitter (no route-specific authored artwork switches).
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';import {gunzipSync as unzip} from 'node:zlib';
import {createRequire,registerHooks} from 'node:module';import {join} from 'node:path';
import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const [root,screen,out]=process.argv.slice(2),base=pathToFileURL(root+'/src/').href;
registerHooks({load(u,c,next){const a=next(u,c);return u.startsWith(base)&&a.source?{...a,source:Buffer.from(a.source).toString()
 .replace('export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);','export const METRES_PER_LON = 76762.59317717305;')
 .replaceAll('import.meta.env.BASE_URL',"'/offline-preflight/'")}:a;}});
const mod=p=>import(pathToFileURL(join(root,'src',p)).href);
const requ=createRequire(join(root,'package.json'));
const [T,{Buildings},{Terrain}]=await Promise.all([import(pathToFileURL(requ.resolve('three').replace(/three\.cjs$/,'three.module.js')).href),
 mod('render/buildings.ts'),mod('sim/terrain.ts')]);
const h=x=>createHash('sha256').update(x).digest('hex'),world=p=>read(join(root,'public','world',p)),obj=p=>JSON.parse(world(p)),
 arr=a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
const u=obj('terrain.json'),tb=unzip(world(u.file));assert.equal(h(tb),u.sha256);
const terrain=new Terrain(u,new Int16Array(tb.buffer,tb.byteOffset,tb.length/2));
const ix=obj('buildings/index.json'),data=world('buildings/'+ix.file);assert.equal(h(data),ix.sha256);
const input=read(screen),targets=JSON.parse(input);
const roofRows=[];
for(const route of targets.routes)for(const row of route.firstEight){
 const tile=ix.tiles.find(t=>t.id===row.tile);assert.ok(tile&&tile.sha256===row.tileSha256);
 const src=data.subarray(tile.offset,tile.offset+tile.bytes);assert.equal(h(src),tile.sha256);
 const features=JSON.parse(unzip(src)).features;assert.equal(features.length,tile.count);
 const f=features[row.ordinal];assert.equal(h(JSON.stringify(f)),row.sourceRowSha256);
 const b=new Buildings(new T.Scene(),terrain,[tile],{read:async()=>{throw Error('no network in stock audit');}},ix.sha256);
 const owner=b.generate(features,b.tiles[0],false,row.ordinal),g=owner.geometry,startEnd=owner.userData.beaconTriangles;
 assert.equal(g.index,null);assert.ok(startEnd[0]<startEnd[1]&&startEnd.every(x=>x%3===0));
 const a=g.attributes.position, role=g.attributes.topFlag, ns=[];
 for(let j=startEnd[0];j<startEnd[1];j+=3){
  const r=role.getX(j);assert.equal(role.getX(j+1),r);assert.equal(role.getX(j+2),r);
  if(r)ns.push(j,j+1,j+2);
 }
 assert.ok(ns.length>=3);const yy=ns.map(i=>a.getY(i));
 const height=[Math.min(...yy),Math.max(...yy)],roofTotals=ns.length/3;
 roofRows.push({route:route.route,tile:tile.id,ordinal:row.ordinal,source:row.sourceRowSha256,runSHA:h(arr(a)),
  targetSpan:startEnd,roofTotals,actualStockMinMaxY:height,flatBeforeSpecialRouteMedia:height[0]===height[1],planesAreModelOnly:true,
  upperBoundAtNearestSamplePx:Math.max(...row.estimatedScreenStages.map(s=>s.approxRoofPixelArea))});
 g.dispose();
}
write(out,JSON.stringify({scope:'Unmodified baseline stock Buildings renderer, exact packed rows and raw emitted vertices. Route-specific authored branches omitted and checked separately before new candidate allocations. No images/new data or approval implied.',screenSHA:h(input),buildingsSHA:ix.sha256,roofRows},null,2)+'\n');
for(const q of roofRows)console.log(q.route,q.tile,q.ordinal,q.flatBeforeSpecialRouteMedia?'flat':'not flat',q.roofTotals,q.upperBoundAtNearestSamplePx);
