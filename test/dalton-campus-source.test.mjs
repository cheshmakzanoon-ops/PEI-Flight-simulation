import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Buildings} from '../src/render/buildings.ts';
import {Terrain} from '../src/sim/terrain.ts';
import {Cover} from '../src/sim/cover.ts';
import {verifyDecodedCover} from '../src/sim/cover-proof.ts';
import {project} from '../src/sim/geo.ts';
import {spawn} from '../src/sim/flight.ts';
import {standardLandAtlasMatches} from '../src/render/meadow-standard.ts';
import {CANOPY_FENCE} from '../src/render/canopy-fence.generated.ts';
import {DALTON_CAMPUS_ROUTE,daltonCampusSiteAdmitted,daltonCampusTakeReady} from '../src/app/dalton-campus-option.ts';
import {DALTON_MAIN_HIP} from '../src/render/dalton-main-hip.ts';
import {daltonPeerVertices} from '../src/render/dalton-campus-roof-seat.ts';

const json=(rel)=>JSON.parse(readFileSync(new URL(rel,import.meta.url),'utf8'));
const read=(rel)=>readFileSync(new URL(rel,import.meta.url));
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const attr=(a)=>sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
const snapshot=(g)=>Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,attr(a)]));
const expected={
 stock:{
  position:'0174c33071d0d0199fe73faf5c79826e2586945585d0f2c57a2ea854f3b637ec',
  uv:'2f2ae5f6fe3c5d5c6f5109a3efc42db8d814bc33acfb073b4c8069a3fce3548f',
  color:'1c9f978488aac3193243cf5ee7004eb65d8574a921ce58f39c59d9ef233e8b58',
  topFlag:'29c74c943b737bdcffb9182776696af219cfad199cb3e76af4700450a10f8679',
  facadeStyle:'ffab9d31cec971e16e1d3bf43999eed3055e7cec04acbb74bb60f7a652547950',
  normal:'ee23074e8c55700923988a4777681316c0d588f2a8c1ccfb04d0ed2109bef010'
 },
 hip:{
  position:'2ad2adf9e4968307061621297d2dc2660af3f0e936e75d2cc1f95d24ff12a42c',
  uv:'1e4b0337b37f93653295fde896b7dc58fc011a8a305b6fdf10633ccad9473107',
  color:'a37da61aedd81734d8e34c05d8b7ae6e3d7369ab79b03eaba545d34684df2d14',
  topFlag:'2917e17e1beddb33afba4af5b1ec0c615e4a8b0a89c934e9e56da1cbd875e90d',
  facadeStyle:'e102c753980cef4647653910b3e6d4cf8b9ca004dd83a556bfca3b17e0aa17b4',
  normal:'744f1cd89326a4e96637e72c2c8bdd42edb4006fecd20d59f509e914111ff230'
 }
};
const source='../public/world/';
const idx=json(source+'buildings/index.json'),meta=json(source+'terrain.json'),cmeta=json(source+'cover.json');
const pack=read(source+'buildings/tiles.pack'),h=gunzipSync(read(source+meta.file)),coverBytes=gunzipSync(read(source+'cover.bin.gz'));
assert.equal(sha(pack),DALTON_MAIN_HIP.atlas);
assert.equal(sha(h),meta.sha256);
assert.equal(sha(coverBytes),CANOPY_FENCE.pins.coverDecoded);
assert.equal(cmeta.compressedSha256,CANOPY_FENCE.pins.cover);
const terrain=new Terrain(meta,new Int16Array(h.buffer,h.byteOffset,h.length/2));
const cover=new Cover(meta.width,meta.height,new Uint8Array(coverBytes),undefined,cmeta.compressedSha256);
const original=idx.tiles.find(t=>t.id===DALTON_MAIN_HIP.id);
const part=pack.subarray(original.offset,original.offset+original.bytes);
assert.equal(sha(part),DALTON_MAIN_HIP.digest);
const raw=(p)=>p.buffer.slice(p.byteOffset,p.byteOffset+p.length);
const boot=(own,capital=false,response=part,ground=terrain)=>{
 const calls=[],scene=new T.Scene(),source={async read(...args){calls.push(args);return raw(response);}};
 const actor=new Buildings(scene,ground,[original],source,idx.sha256);
 if(capital){actor.enableCapitalSourceRoof();actor.enableTignishRoof();}
 if(own)actor.enableDaltonCampusRoof();
 const t=actor.tiles[0];actor.wanted.add(t.id);
 return {actor,scene,t,calls,load:()=>actor.load(t),current:()=>actor.meshes.get(t.id)};
};

test('published terrain and Cover reproduce the signed dry position and original virtual spawn',async()=>{
 const p=project(DALTON_CAMPUS_ROUTE.lon,DALTON_CAMPUS_ROUTE.lat);
 assert.equal(await verifyDecodedCover(cover),CANOPY_FENCE.pins.coverDecoded);
 assert(daltonCampusSiteAdmitted(standardLandAtlasMatches(terrain,meta.sha256,cover),meta.sha256,p.x,p.z,
  terrain.isLand(p.x,p.z)&&cover.distance(terrain,p.x,p.z)>0,terrain.meshElevation(p.x,p.z)));
 const f=spawn(DALTON_CAMPUS_ROUTE,(x,z)=>({height:terrain.contactHeight(x,z,true),land:true,runway:false}));
 assert(daltonCampusTakeReady({...f,origin:p,trusted:true,dispatch:true,matching:true,painted:true,shown:true,stockPath:true}));
 assert.equal(f.y,terrain.contactHeight(p.x,p.z,true)+56);
});

test('real Q658 loader preserves every original source byte on Standard/Capital and stages only the own signed row',async()=>{
 for(const [own,capital] of [[false,false],[false,true],[true,false],[true,true]]){
  const q=boot(own,capital);
  await q.load();
  const m=q.current(),stock=m.geometry,mat=m.material;
  assert.deepEqual(q.calls,[[DALTON_MAIN_HIP.offset,DALTON_MAIN_HIP.bytes]]);
  assert.deepEqual(snapshot(stock),expected.stock);
  assert.equal(sha(mat.vertexShader),'0d53b72c008f4b429c6569b02263f2c8e25a99c6ccbc344b4dbdebb607c20ac5');
  assert.equal(sha(mat.fragmentShader),'cfc44caaca0bf2cdb0e2ba67800b16be29e16b4605d35d07b91422f27e1bae5d');
  assert.deepEqual(q.scene.children,[m]);
  assert.equal(q.actor.daltonCampusRoofState,own?'ready':'stock');
  assert.equal(q.actor.beginDaltonCampusRoof(false),false);
  assert.equal(q.actor.beginDaltonCampusRoof(true),own);
  if(own){
   assert.equal(m.material,mat);assert(daltonPeerVertices(stock,m.geometry));
   assert.deepEqual(snapshot(m.geometry),expected.hip);
   assert.equal(m.geometry.getAttribute('position').count-stock.getAttribute('position').count,156);
  }
  q.actor.releaseDaltonCampusRoof();
  assert.equal(m.geometry,stock);
 }
});
test('one wrong-but-decodable wire, unsafe terrain seat, or registry loss never substitutes stock',async()=>{
 const wrong=Buffer.from(part);wrong[9]^=1;assert.notEqual(sha(wrong),DALTON_MAIN_HIP.digest);
 assert.deepEqual(gunzipSync(wrong),gunzipSync(part));
 const off=new Proxy(terrain,{get(t,k){return k==='meshElevation'?((x,z)=>t.meshElevation(x,z)+1):Reflect.get(t,k,t);}});
 for(const [body,ground] of [[wrong,terrain],[part,off]]){
  const q=boot(true,false,body,ground);await q.load();
  const m=q.current(),stock=m.geometry;
  assert.equal(q.actor.daltonCampusRoofState,'stock');
  assert.equal(q.actor.beginDaltonCampusRoof(true),false);assert.equal(m.geometry,stock);
  assert.deepEqual(q.scene.children,[m]);assert.deepEqual(q.calls,[[DALTON_MAIN_HIP.offset,DALTON_MAIN_HIP.bytes]]);
 }
 const q=boot(true);await q.load();const m=q.current(),stock=m.geometry;
 assert(q.actor.beginDaltonCampusRoof(true));
 q.actor.wanted.clear();q.actor.checkDaltonCampusFrame(true);
 assert.equal(m.geometry,stock);assert.equal(q.actor.beginDaltonCampusRoof(true),false);
});
