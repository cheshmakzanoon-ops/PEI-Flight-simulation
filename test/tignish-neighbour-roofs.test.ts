import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {tignishTile,tignishOwner,tignishRidge,tignishRoofRequested,TIGNISH_ROW,TIGNISH_TILE,TIGNISH_ROOF_ROUTE} from '../src/render/tignish-neighbour-roofs.ts';
import {TIGNISH_NEIGHBOUR_ROOF_DEPARTURE} from '../src/sim/places.ts';
import {project} from '../src/sim/geo.ts';
import {neutralRoofEdge,neutralRoofHeight} from '../src/render/neutral-roof.ts';

const base=new URL('../public/world/buildings/',import.meta.url),index=JSON.parse(readFileSync(new URL('index.json',base),'utf8'));
const tile=index.tiles.find((v:{id:string})=>v.id===TIGNISH_TILE),pack=readFileSync(new URL(index.file,base)),raw=pack.subarray(tile.offset,tile.offset+tile.bytes);
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const source=JSON.parse(gunzipSync(raw).toString()).features,row=source[TIGNISH_ROW];
const ring:Array<{x:number;z:number}>=row.footprint.map(([a,b]:number[])=>project(a,b));
const center=ring.reduce((p,q)=>({x:p.x+q.x/ring.length,z:p.z+q.z/ring.length}),{x:0,z:0});

test('only exact Tignish signed owner admits, not nearby coordinates or a changed plan',()=>{
 assert.equal(sha(pack),index.sha256);assert.equal(sha(raw),tile.sha256);
 assert(tignishTile(index.sha256,tile)&&tignishOwner(index.sha256,tile,sha(raw),source));
 for(const q of [{...tile,id:'q221231'},{...tile,count:309},{...tile,offset:tile.offset+1},{...tile,bytes:tile.bytes-1},{...tile,bounds:tile.bounds.toReversed()}])assert(!tignishTile(index.sha256,q));
 assert(!tignishOwner(index.sha256,tile,'',source));assert(!tignishOwner(undefined,tile,sha(raw),source));assert(!tignishOwner(index.sha256,tile,sha(raw),source.slice(1)));
 for(const fake of [{...row,height:7.10},{...row,minHeight:2.05},{...row,holes:[]},{...row,footprint:row.footprint.toReversed()},
  {...row,footprint:[row.footprint[0],[row.footprint[1][0]+.000001,row.footprint[1][1]],...row.footprint.slice(2)]}]){
  const changed=source.slice();changed[TIGNISH_ROW]=fake;assert(!tignishOwner(index.sha256,tile,sha(raw),changed));}
});

test('two nonhorizontal planes meet continuously inside the existing outline; no unsupported grade',()=>{
 const flat=()=>20,base=20.05;
 const roof=tignishRidge(ring,center,base,flat);assert(roof);assert.equal(roof.planes.length,2);
 const rim=ring.map(p=>roof.datum+neutralRoofHeight(p,center,roof.planes));assert(Math.min(...rim)>21.8);assert(Math.max(...rim)<27.3);
 const cuts=ring.flatMap((a,i)=>neutralRoofEdge(a,ring[(i+1)%ring.length],center,roof.planes).slice(1,-1));assert.equal(cuts.length,2);
 assert(Math.hypot(cuts[0].x-cuts[1].x,cuts[0].z-cuts[1].z)>28);for(const q of cuts){
  const both=roof.planes.map(([y,x,z])=>y+x*(q.x-center.x)+z*(q.z-center.z));assert(Math.abs(both[0]-both[1])<1e-6);}
 assert(!tignishRidge(ring,center,19,flat));assert(!tignishRidge(ring,center,NaN,flat));assert(!tignishRidge(ring,center,base,()=>NaN));
 assert(!tignishRidge(ring,center,base,(x,z)=>x===ring[3].x&&z===ring[3].z?30:20));
 assert(!tignishRidge(ring,{x:center.x+.01,z:center.z},base,flat));assert(!tignishRidge(ring.slice(1),center,base,flat));
});

test('normal Standard flight only; study/conflicting/duplicate options stay unchanged',()=>{
 assert.equal(TIGNISH_NEIGHBOUR_ROOF_DEPARTURE.id,TIGNISH_ROOF_ROUTE);
 for(const q of ['', 'departure=tignish-rooftops','departure=tignish-rooftops&scenery=standard&diagnostics','departure=harbour-low'])assert(tignishRoofRequested(new URLSearchParams(q)));
 for(const q of ['scenery=detail','qa','unknown=1','departure=a&departure=b','scenery=standard&scenery=standard','buildingShadows'])assert(!tignishRoofRequested(new URLSearchParams(q)));
});
