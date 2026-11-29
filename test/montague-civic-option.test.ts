import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {project} from '../src/sim/geo.ts';
import {SITES,MONTAGUE_BRIDGE_DEPARTURE} from '../src/sim/places.ts';
import {sceneryDeparture} from '../src/app/scenery-profile.ts';
import {MONTAGUE_CIVIC_SITE,MONTAGUE_CIVIC_WIRE,montagueCivicDigest,montagueCivicRasterDimensions,montagueCivicRequested,montagueCivicSiteAdmitted} from '../src/app/montague-civic-option.ts';

test('only the exact bookmark in Standard can offer the northern Hall pass',()=>{
 for(const query of ['?departure=montague-civic-bays','?scenery=standard&diagnostics&departure=montague-civic-bays',
  '?departure=montague-civic-bays&diagnostics=&scenery=standard'])assert.equal(montagueCivicRequested(query),true,query);
 for(const query of ['', '?departure=montague','?departure=montague-bridge-low&montagueFoundationPreview',
  '?departure=montague-civic-bays&scenery=detail','?departure=montague-civic-bays&montagueFoundationPreview',
  '?departure=montague-civic-bays&diagnostics=true','?departure=montague-civic-bays&scenery=standard&scenery=standard',
  '?departure=montague-civic-bays&departure=montague-civic-bays','?departure=%6dontague-civic-bays','?departure=montague-civic-bays&',
  '?departure=montague-civic-bays&inlandRelief'])assert.equal(montagueCivicRequested(query),false,query);
});
test('the north approach is distinct without shifting any older route or fallback',()=>{
 const stock=SITES.map(s=>s.id);
 assert(!stock.includes(MONTAGUE_CIVIC_SITE.id));
 assert.equal(sceneryDeparture('',stock),0);
 for(const id of [MONTAGUE_CIVIC_SITE.id,MONTAGUE_BRIDGE_DEPARTURE.id])
  assert.equal(sceneryDeparture('?departure='+id,stock),stock.indexOf('montague'));
 const withNorth=[...stock,MONTAGUE_BRIDGE_DEPARTURE.id,MONTAGUE_CIVIC_SITE.id];
 for(const [i,id] of stock.entries())assert.equal(sceneryDeparture('?departure='+id,withNorth),i);
 assert.equal(sceneryDeparture('?departure=montague-bridge-low',withNorth),stock.length);
 assert.equal(sceneryDeparture('?departure=montague-civic-bays',withNorth),stock.length+1);
});
test('the virtual departure only admits the authenticated exact terrain seat',()=>{
 const p=project(MONTAGUE_CIVIC_SITE.lon,MONTAGUE_CIVIC_SITE.lat),q={...p,y:12.0830274577843,terrainAndCover:true,startOnLand:true};
 assert.equal(montagueCivicSiteAdmitted(q),true);
 for(const bad of [{terrainAndCover:false},{startOnLand:false},{x:p.x+.001},{z:p.z-.001},{y:q.y+.001},{x:Infinity},{y:NaN}])
  assert.equal(montagueCivicSiteAdmitted({...q,...bad}),false);
});
test('Montague source capability matches only the original exact index and row bytes',async()=>{
 const idx=readFileSync(new URL('../public/world/buildings/index.json',import.meta.url));
 const pack=readFileSync(new URL('../public/world/buildings/tiles.pack',import.meta.url));
 const pin=MONTAGUE_CIVIC_WIRE,tile=JSON.parse(idx.toString()).tiles.find((r:{id:string})=>r.id===pin.tile);
 assert.deepEqual([tile.offset,tile.bytes,tile.count,tile.sha256],[pin.offset,pin.bytes,pin.count,pin.chunk]);
 const part=Uint8Array.from(pack.subarray(tile.offset,tile.offset+tile.bytes));
 assert.equal(await montagueCivicDigest(Uint8Array.from(idx).buffer,pin.index),true);
 assert.equal(await montagueCivicDigest(part.buffer,pin.chunk),true);
 part[part.length-1]^=1;
 assert.equal(await montagueCivicDigest(part.buffer,pin.chunk),false);
 assert.equal(await montagueCivicDigest(Uint8Array.from([...idx,32]).buffer,pin.index),false);
});

test('north Montague admits only the two individually verified CSS/native rasters',()=>{
 const root={width:1280,height:720,cssWidth:1280,cssHeight:720,deviceRatio:1,rendererRatio:1,cameraAspect:1280/720};
 const size=(width:number,height:number)=>({...root,width,height,cssWidth:width,cssHeight:height,cameraAspect:width/height});
 assert.equal(montagueCivicRasterDimensions(root),true);
 assert.equal(montagueCivicRasterDimensions(size(1080,700)),true);
 for(const bad of [size(1279,720),size(1280,721),size(1440,900),
  {...root,cssWidth:1024,cssHeight:576,deviceRatio:1.25,rendererRatio:1.25},
  {...root,deviceRatio:1.25},{...root,rendererRatio:2},{...root,cameraAspect:1080/700},
  {...root,width:NaN},{...root,height:Infinity}])assert.equal(montagueCivicRasterDimensions(bad),false);
});
