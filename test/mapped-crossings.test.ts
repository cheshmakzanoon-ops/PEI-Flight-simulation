import assert from 'node:assert/strict';import test from 'node:test';import{readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';
import{Scene,ShaderLib,type MeshStandardMaterial}from'three';import{Terrain}from'../src/sim/terrain.ts';import{Roads,decodeRoads}from'../src/render/roads.ts';import{gravelPilot}from'../src/render/aggregate.ts';import{mappedCrossingsRequested,crossingBatch,crossingMaterial}from'../src/render/mapped-crossings.ts';import{CROSSING_TILES}from'../src/render/mapped-crossings.generated.ts';
test('ordinary flight only; a comparison, duplicate, coastal bridge or nonstandard combination skips the optional material',()=>{
 for(const q of ['','departure=charlottetown-north-roofs','departure=spinnakers-low&scenery=standard','diagnostics&departure=hunter-river-trail'])assert(mappedCrossingsRequested(new URLSearchParams(q)),q);
 for(const q of ['departure=bridge','departure=a&departure=b','scenery=detail','qa','seatedRoads','basilicaExteriorStudy','basilicaYardSun','bridgePaintStudy','scenery=standard&scenery=standard','diagnostics&diagnostics'])assert(!mappedCrossingsRequested(new URLSearchParams(q)),q);
});
test('all 22 six-vertex panels are independently recoverable from the complete original Roads/terrain/Three meshes, with exact asphalt and fail-closed local buffers',async()=>{
 const read=(p:string)=>readFileSync(new URL('../public/world/'+p,import.meta.url));const raw=gunzipSync(read('roads.bin.gz')),data=Uint8Array.from(raw).buffer,rows=decodeRoads(data),digest=createHash('sha256').update(raw).digest('hex'),h=gunzipSync(read('height.bin.gz')),terrain=new Terrain(JSON.parse(read('terrain.json').toString()),new Int16Array(h.buffer,h.byteOffset,h.length/2));
 const r=await Roads.create(new Scene(),terrain,undefined,undefined,undefined,undefined,{data,roads:rows,digest,montagueVerified:false},undefined,gravelPilot(),true),priv=r as unknown as {tiles:Map<string,unknown>,mesh:(tile:unknown)=>import('three').Mesh<import('three').BufferGeometry,MeshStandardMaterial>};
 let all=0,storage=0;const kinds=new Map<number,number>();for(const [key,[count]] of Object.entries(CROSSING_TILES)){
  const m=priv.mesh(priv.tiles.get(key)),g=m.geometry,mat=m.material,p=g.attributes.position,old=Object.values(g.attributes).map(q=>createHash('sha256').update(Buffer.from(q.array.buffer,q.array.byteOffset,q.array.byteLength)).digest('hex'));
  const possible=crossingBatch(g,key,mat,digest);assert(possible);assert.equal(possible.slots.length,count);assert.equal(possible.slots.filter(x=>x!==0).length,possible.count*6);assert.equal(g.getAttribute('crossingSlot'),undefined);
  const newMat=crossingMaterial(mat,possible);assert(newMat);assert.equal(newMat.type,mat.type);assert.equal(newMat.depthWrite,mat.depthWrite);assert.equal(newMat.alphaToCoverage,mat.alphaToCoverage);assert.equal(newMat.side,mat.side);assert.equal(newMat.blending,mat.blending);assert.equal(newMat.polygonOffset,mat.polygonOffset);
  const s={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}} as Parameters<typeof newMat.onBeforeCompile>[0];newMat.onBeforeCompile(s,undefined!);
  assert.equal(s.fragmentShader.split('float crossingAmount=0.;').length,2);assert(s.fragmentShader.includes('roadPaveAmount')&&s.fragmentShader.includes('roadNoise'));assert(s.vertexShader.includes('crossingAxes[12]'));
  const priorHook=mat.onBeforeCompile;mat.onBeforeCompile=()=>{};assert.equal(crossingMaterial(mat,possible),undefined);mat.onBeforeCompile=priorHook;const morph=g.morphAttributes;g.morphAttributes={position:[p as import('three').BufferAttribute]};assert.equal(crossingBatch(g,key,mat,digest),undefined);g.morphAttributes=morph;assert.equal(crossingBatch(g,key,mat,'changed'),undefined);assert.equal(crossingBatch(g,'2,1',mat,digest),undefined);
  const v=possible.slots.findIndex(x=>x>0),prior=p.getX(v);p.setX(v,prior+.023);assert.equal(crossingBatch(g,key,mat,digest),undefined);p.setX(v,prior);
  const normals=g.attributes.normal,ny=normals.getY(v);normals.setY(v,ny-.001);assert.equal(crossingBatch(g,key,mat,digest),undefined);normals.setY(v,ny);
  const flag=g.attributes.roadSurface,byte=flag.array[v*2+1];flag.array[v*2+1]=63;assert.equal(crossingBatch(g,key,mat,digest),undefined);flag.array[v*2+1]=byte;
  assert.deepEqual(old,Object.values(g.attributes).map(q=>createHash('sha256').update(Buffer.from(q.array.buffer,q.array.byteOffset,q.array.byteLength)).digest('hex')));
  for(let i=0;i<possible.count;i++){const style=possible.profile[i*2+1];kinds.set(style,1+(kinds.get(style)??0));assert(possible.profile[i*2]>=1&&possible.profile[i*2]<8);}
  all+=possible.count;storage+=possible.slots.byteLength;
 }
 assert.equal(all,22);assert.deepEqual([...kinds].sort(),[[1,18],[2,2],[3,2]]);assert.equal(storage,70524);
});
