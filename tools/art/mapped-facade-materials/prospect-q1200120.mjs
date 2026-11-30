/** Separate fixed root-nominated six roles; identifies source ABI only. */
import {readFileSync as read} from 'node:fs';
import {gunzipSync as gzip} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {makeLane,oldWall,forkSources} from './facade.ts';
const [app,path]=process.argv.slice(2), input=read(path);
const H=x=>createHash('sha256').update(x).digest('hex'), hex=a=>H(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
assert.equal(H(input),'8c39b168b5c908c21b71e00d4518851e00bfeb466cc880d6da7d9822bafa2481');
assert.equal(H(read(resolve(app,'src/render/buildings.ts'))),'d7437c1992c6eb48aa20db1991a23f9fd1f6500bbccb747dc598ebecba8809a5');
const tileID='q1200120',fixed=[7,232,114,211,94,104], rw=f=>read(resolve(app,'public/world/',f)),js=f=>JSON.parse(rw(f));
const role=JSON.parse(input).rows.filter(r=>r.tile===tileID&&fixed.includes(r.ordinal));
assert.equal(role.length,6);assert.equal(role.find(r=>r.ordinal===104).kind,'house');
const [T,{Terrain},{Buildings},{HOME_FORMS},{TOWN_WALL_CORE_AREAS}]=await Promise.all(
 ['node_modules/three/build/three.module.js','src/sim/terrain.ts','src/render/buildings.ts',
  'src/render/home-envelopes.generated.ts','src/render/town-wall-optics.ts'].map(f=>import(pathToFileURL(resolve(app,f)))));
const atlas=js('buildings/index.json'),t=js('terrain.json'),height=gzip(rw(t.file)),pack=rw('buildings/'+atlas.file);
assert.equal(H(pack),'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557');
assert.equal(H(height),t.sha256);
const tile0=atlas.tiles.find(a=>a.id===tileID), wire=pack.subarray(tile0.offset,tile0.offset+tile0.bytes), wireSHA=H(wire);
assert(role.every(r=>r.wire===wireSHA));assert(!HOME_FORMS[tileID]?.some(([i])=>fixed.includes(i)));
const features=JSON.parse(gzip(wire)).features;
const land=new Terrain(t,new Int16Array(height.buffer,height.byteOffset,height.byteLength/2)),s=new T.Scene();
s.environment=new T.Texture();
const B=new Buildings(s,land,[tile0],undefined,atlas.sha256,
 undefined,undefined,undefined,undefined,false,undefined,undefined,false,undefined,undefined,undefined,undefined,undefined,
 {panorama:s.environment,gain:{value:1},mode:'core',areas:TOWN_WALL_CORE_AREAS});
const tile=B.tiles[0];
const arrays=g=>({P:g.getAttribute('position')?.array,uv:g.getAttribute('uv')?.array,roof:g.getAttribute('topFlag')?.array,
 facade:g.getAttribute('facadeStyle')?.array,town:g.getAttribute('townWallFit')?.array});
let whole;const scopes=[],results=[];
for(const i of fixed){
 const r=role.find(r=>r.ordinal===i),f=features[i],key=tileID+'/'+i;
 const m=B.generate(features,tile,false,i),g=m.geometry,a=arrays(g);
 const [start,end]=m.userData.beaconTriangles??[];
 const noVeto=!(f.holes?.length)&&m.material===B.mat&&start>=0&&end>=start+6*f.footprint.length;
 const walls=f.footprint.map((_,edge)=>({start:start+6*edge,edge}));
 const payload={key,kind:r.kind,walls,pureStockOnly:true,completeExterior:true};
 const lane=noVeto?makeLane(a,[payload]):undefined;
 const wholeSHA=hex(a.P);
 if(!whole)whole=wholeSHA;else assert.equal(wholeSHA,whole);
 const V=m.material.vertexShader,F=m.material.fragmentShader;
 results.push({ordinal:i,kind:r.kind,sourceRow:[start,end],groups:g.groups.length,width:lane?Math.max(...walls.map(({start})=>oldWall(a,start).width)):null,
  wallCount:f.footprint.length,seatedSides:lane?walls.map(({start,edge})=>({edge,span:[start,start+6],pack:Array.from(lane.attribute.array.slice(start*4,start*4+4))})):[],
  readyOnlyForSourceFixture:!!lane&&!!forkSources(V,F,{V,F})});
 if(results.at(-1).readyOnlyForSourceFixture)scopes.push(payload);
 g.dispose();
}
const m=B.generate(features,tile),a=arrays(m.geometry),V=m.material.vertexShader,F=m.material.fragmentShader;
assert.equal(hex(a.P),whole);
const z=makeLane(a,scopes);
const src=forkSources(V,F,{V,F});
console.log(JSON.stringify({scope:'detached CPU source compatibility only; no native/attribution authorization, no cue changes',
 wire:wireSHA,rows:features.length,vertices:a.roof.length,wholeAttributes:Object.fromEntries(Object.entries(a).filter(([,v])=>v).map(([k,v])=>[k,hex(v)])),
 oldV:H(V),oldF:H(F),forkV:src?H(src.vertex):null,forkF:src?H(src.fragment):null,
 authoredFullAttribute:z?{bytes:z.bytes,whole:hex(z.attribute.array),walls:z.walls}:null,results},null,2));
