// Export the ordinary fitted-town owner with all replacement switches disabled.
// Run from the repository root; previous buffers and wall-foot grade are inputs to the independent raster audit.
import {project} from '../../../src/sim/geo.ts';
import {readFileSync as read,openSync,fstatSync,readSync,closeSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Scene,Texture} from 'three';
import {Buildings} from '../../../src/render/buildings.ts';
import {Terrain} from '../../../src/sim/terrain.ts';
import {TOWN_WALL_CORE_AREAS,townTileRegion} from '../../../src/render/town-wall-optics.ts';

const base='public/world/',bounds='buildings/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const m=JSON.parse(read(base+bounds+'index.json'));
assert.equal(m.sha256,'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557','signed building archive identity');
const [,,caseFile,rowArg,out]=process.argv;
if (!caseFile || !rowArg || !out) throw Error('Expected: stock.mjs CASE_JSON ROW OUTPUT_JSON');
const recipe=JSON.parse(read(caseFile));assert.equal(recipe.atlasSHA256,m.sha256);
const a=m.tiles.find(x=>x.id===recipe.tile.id),key=recipe.tile.sha256;
assert.deepEqual(a,recipe.tile);
const bunch=Buffer.alloc(a.bytes), fd=openSync(base+bounds+'tiles.pack','r');
try{
  assert(fstatSync(fd).size>=a.offset+a.bytes);
  assert.equal(readSync(fd,bunch,0,a.bytes,a.offset),a.bytes);
} finally { closeSync(fd); }
assert.equal(sha(bunch),key);
const {features}=JSON.parse(gunzipSync(bunch,{maxOutputLength:5000000}));
assert.equal(features.length,recipe.tile.count);

const h=read(base+'terrain.json');
assert.equal(sha(h),'77c9417c6bd4f4286ea4ca86a4625be30f779f33272dd7a8a4af13e001de7e98');
const hm=JSON.parse(h);
const v=gunzipSync(read(base+hm.file),{maxOutputLength:4096*2720*2});
assert.equal(sha(v),hm.sha256);
const terrain=new Terrain(hm,new Int16Array(v.buffer,v.byteOffset,v.byteLength/2));
const scene=new Scene();scene.environment=new Texture();
const stream=new Buildings(scene,terrain,m.tiles,undefined,m.sha256,undefined,undefined,
 undefined,undefined,false,undefined,undefined,false,undefined,undefined,undefined,undefined,undefined,
 {panorama:scene.environment,gain:{value:1},mode:'core',areas:TOWN_WALL_CORE_AREAS});
const tile=stream.tiles.find(t=>t.id===recipe.tile.id);
assert(townTileRegion(tile.x1,tile.z1,tile.x2,tile.z2,TOWN_WALL_CORE_AREAS));
const slot=Number(rowArg); assert(Number.isInteger(slot)&&slot>=0&&slot<recipe.tile.count&&!recipe.protected.includes(slot));const mesh=stream.generate(features,tile,false,slot);

const pos=mesh.geometry.getAttribute('position');

assert.equal(mesh.geometry.index,null);
const bytes=Buffer.from(pos.array.buffer,pos.array.byteOffset,pos.array.byteLength);


const G=mesh.geometry,R=features[slot], arr={offset:mesh.position.toArray(), attrs:Object.keys(G.attributes),data:mesh.userData,hash:sha(bytes)};
const earth=R.footprint.map(([lon,lat])=>project(lon,lat));const c=earth.reduce((p,v)=>[p[0]+v.x,p[1]+v.z],[0,0]).map(x=>x/earth.length);
arr.base=terrain.meshElevation(c[0],c[1])+.05;arr.rim=earth.map(q=>terrain.meshElevation(q.x,q.z));arr.c=c;
const [v0,v1]=mesh.userData.beaconTriangles;arr.span=[v0,v1];arr.attributes={};for(const name of Object.keys(G.attributes)){const att=G.getAttribute(name);arr.attributes[name]=Array.from(att.array.slice(v0*att.itemSize,v1*att.itemSize));}
writeFileSync(out,JSON.stringify(arr),{flag:'wx'});
