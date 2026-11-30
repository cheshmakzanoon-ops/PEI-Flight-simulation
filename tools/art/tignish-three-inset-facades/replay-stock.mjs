/** Current canonical + private V6 actual CPU scene generator; no DOM/WebGL/network. */
import {readFileSync as read} from 'node:fs';
import {gunzipSync}from'node:zlib';
import {pathToFileURL}from'node:url';
import {resolve} from 'node:path';
import {createHash}from'node:crypto';
import {registerHooks}from'node:module';
import assert from'node:assert/strict';
import *as T from'three';
import {prepareTignishDepth,SOURCE_DIGESTS,COUNT,TARGETS}from'./src/source.ts';
const from=process.argv.slice(2).map(x=>resolve(x));assert.equal(from.length,2);
const bases=from.map(p=>pathToFileURL(p+'/src/').href);
registerHooks({load(u,c,n){
 const r=n(u,c);
 if(!bases.some(s=>u.startsWith(s))||!r.source)return r;
 return {...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'").replaceAll('import.meta.env?.BASE_URL',"'/'")};
}});
const H=x=>createHash('sha256').update(x).digest('hex');
const own=p=>read(new URL('input/'+p,import.meta.url));
const prep=await prepareTignishDepth(Object.fromEntries(Object.keys(SOURCE_DIGESTS).map(k=>[k,own(k)])));
const prior=JSON.parse(own('OLD-SCOPE.json'));
const report=[];
for(const [i,c]of from.entries()){
 const I=p=>import(bases[i]+p+'.ts');
 const [{Terrain},{Buildings}]=await Promise.all(['sim/terrain','render/buildings'].map(I));
 const readWorld=p=>read(c+'/public/world/'+p), raw=readWorld('buildings/index.json'),index=JSON.parse(raw);
 assert.equal(index.sha256,prior.atlas);
 const h=JSON.parse(readWorld('terrain.json')),light=gunzipSync(readWorld(h.file));assert.equal(h.sha256,H(light));
 const scene=new T.Scene(),te=new Terrain(h,new Int16Array(Uint8Array.from(light).buffer));
 const b=new Buildings(scene,te,index.tiles,{read(){throw Error('no pack network');}},index.sha256);
 b.enableTignishRoof();b.enableCapitalSourceRoof();
 const take=b.tiles.find(m=>m.id==='q22301'), Q=index.tiles.find(m=>m.id==='q22301');
 assert.equal(Q.sha256,SOURCE_DIGESTS['q22301.wire.gz']);
 const q=JSON.parse(gunzipSync(own('q22301.wire.gz'))).features;
 const m=b.generate(q,take,false,undefined,false,Q.sha256);m.updateMatrixWorld(true);
 assert.equal(m.geometry.getAttribute('position').count,COUNT);
 const typed=Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,a])=>[k,H(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))]));
 assert.deepEqual(typed,prior.target.attributeSHA);
 assert.equal(H(m.material.vertexShader),prior.target.stockV);assert.equal(H(m.material.fragmentShader),prior.target.stockF);
 assert.deepEqual(Float32Array.from(m.matrixWorld.elements),Float32Array.from(prior.target.M));
 const e=await prep.complementFor(m.geometry,'node-only');assert.equal(e.index.count,COUNT-18);
 assert(e.index.array.every(x=>!TARGETS.some(([,lo])=>x>=lo&&x<lo+6)));
 const nodes={};
 for(const k of Object.keys(typed)){
  const original=m.geometry.getAttribute(k).array,copied=e.getAttribute(k).array;assert.notEqual(original,copied);
  assert(Buffer.from(original.buffer).equals(Buffer.from(copied.buffer)));
  nodes[k]=H(Buffer.from(copied.buffer));
 }
 const leaf=Object.values(m.geometry.attributes)[0],bad=e.clone();bad.setIndex(null);
 bad.getAttribute('position').array[2]+=.25;
 await assert.rejects(()=>prep.complementFor(bad,'node-only'),/wrong exact original position/);
 const protectedQ=b.tiles.find(m=>m.id==='q221232');
 assert(protectedQ,'whole protected Tignish tile still present in both source tables');
 report.push({role:i===0?'canonical':'private V6',buildingModule:H(read(c+'/src/render/buildings.ts')),
  originalAtlas:index.sha256,typed,keptAllStockLanes:nodes,stockProgram:prep.stockProgramMetadata,
  complementESha256:H(Buffer.from(e.index.array.buffer)),complementIndices:e.index.count,protectedTile:'q221232'});
 assert(leaf.array.length&&m.geometry.index===null,'stock owner was altered');
}
console.log(JSON.stringify({scope:'CPU original generation and copied nonselected lattice only; no fresh native ownership',report},null,2));
