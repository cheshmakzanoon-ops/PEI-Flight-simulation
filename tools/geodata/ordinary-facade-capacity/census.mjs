import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write}from'node:fs';
import {resolve}from'node:path';
import {pathToFileURL}from'node:url';
import {createHash}from'node:crypto';
import {gunzipSync}from'node:zlib';
import {registerHooks}from'node:module';
import *as T from'three';
import {shellWallLane}from'./wall-layout.ts';
const [C,out]=process.argv.slice(2),base=pathToFileURL(resolve(C,'src')+'/').href;
const H=x=>createHash('sha256').update(x).digest('hex');
const load=f=>import(base+f+'.ts');
const Path=name=>new URL(name,import.meta.url);
const Lraw=read(Path('PLAN.json')),L=JSON.parse(Lraw);
assert.equal(H(read(Path('wall-layout.ts'))),L.layout);
const pin=read(resolve(C,'src/render/buildings.ts'));assert.equal(H(pin),L.mainEngineSource);
function put(s,key,t){assert.equal(s.split(key).length,2,key);return s.replace(key,t);}
registerHooks({load(u,c,n){
 const r=n(u,c);if(!u.startsWith(base)||!r.source)return r;
 let s=Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'").replaceAll('import.meta.env?.BASE_URL',"'/'");
 if(u===base+'render/buildings.ts'){
   const floor='  for(let i=0;i<features.length;i++){\n   if(wharfSpans)';
   s=put(s,floor,'  const spanCensus:number[]=[],planned=new Set<number>();\n'+floor.replace('   if(wharfSpans)','   spanCensus.push(P.length/3);\n   if(wharfSpans)'));
   const cap='   const preserveRoofFoot=';
   s=put(s,cap,'   if(!facade&&rings.length===1&&!fit&&!neutral&&!neutralSource&&!compound&&!compoundSource&&!townSpans)planned.add(i);\n'+cap);
   s=put(s,'  return mesh;','  spanCensus.push(P.length/3);mesh.userData.provinceCpuStudy={spanCensus,planned};\n  return mesh;');
 }
 return {...r,source:s};
}});
const js=f=>JSON.parse(read(resolve(C,'public/world',f)));
const t=js('terrain.json'),a=js('buildings/index.json'),wire=read(resolve(C,'public/world/buildings',a.file));
assert.equal(H(wire),L.atlas);assert.equal(a.sha256,L.atlas);assert.equal(a.tiles.length,295);
const height=gunzipSync(read(resolve(C,'public/world',t.file)));assert.equal(H(height),t.sha256);
const [{Buildings},{Terrain},{HOME_FORMS}]=await Promise.all([load('render/buildings'),load('sim/terrain'),load('render/home-envelopes.generated')]);
const home=new Set(Object.entries(HOME_FORMS).flatMap(([tile,rows])=>rows.map(r=>tile+'/'+r[0])));assert.equal(home.size,928);
const land=new Terrain(t,new Int16Array(height.buffer,height.byteOffset,height.byteLength/2)),scene=new T.Scene();
const b=new Buildings(scene,land,a.tiles,undefined,a.sha256);
const known=new Set(L.excludeKnownIndependentlyScopedTiles),tiles=[];
const make=()=>({selectedShells:0,selectedFaces:0,kinds:[0,0,0],candidateTiles:0});
const all=make(),regions={west:make(),center:make(),east:make()};
for(const ident of a.tiles){
 const w=wire.subarray(ident.offset,ident.offset+ident.bytes);assert.equal(H(w),ident.sha256);
 const features=JSON.parse(gunzipSync(w)).features;assert.equal(features.length,ident.count);
 if(known.has(ident.id)){tiles.push({id:ident.id,rows:features.length,scope:'reserved entirely'});continue;}
 const tile=b.tiles.find(x=>x.id===ident.id);assert(tile);
 const m=b.generate(features,tile,false,undefined,false,ident.sha256),
  g=m.geometry,rows=m.userData.provinceCpuStudy;
 const span=rows.spanCensus;if(span.at(-1)!==g.attributes.position.count||span.length!==features.length+1)throw Error('Exact original ownership partition '+tile.id);
 const p=g.attributes.position.count,ordinal=[],spans=[];
 for(let i=0;i<span.length-1;i++)if(span[i+1]>span[i]){ordinal.push(i);spans.push({start:span[i],end:span[i+1]});}
 let note;
 if(!p||m.material!==b.mat||g.index||Object.keys(g.attributes).length!==6){note='not ordinary baseline ShaderMaterial / ABI';g.dispose();tiles.push({id:ident.id,rows:features.length,scope:note});continue;}
 const lane=shellWallLane(g,spans,m.position.x,m.position.z);
 assert(lane&&lane.summary.length===spans.length);
 const counts=make();let fanFaces=0;
 for(const [j,s] of lane.summary.entries()){
   const o=ordinal[j];
   if(!s.shape||!s.accepted||home.has(tile.id+'/'+o)||!rows.planned.has(o))continue;
   counts.selectedShells++;counts.selectedFaces+=s.accepted;counts.kinds[s.shape-1]++;
 }
 const loc=m.position.x< -28000?'west':m.position.x>=40000?'east':'center'; const agg=regions[loc];
 for(const x of [all,agg]){x.selectedShells+=counts.selectedShells;x.selectedFaces+=counts.selectedFaces;if(counts.selectedShells)x.candidateTiles++;counts.kinds.forEach((n,i)=>x.kinds[i]+=n);}
 tiles.push({id:tile.id,rows:features.length,vertices:p,selectedShells:counts.selectedShells,selectedFaces:counts.selectedFaces,shapeShells:counts.kinds,loc});
 g.dispose();
}
assert.equal(tiles.reduce((n,x)=>n+x.rows,0),85866);
const report={scope:L.scope,atlas:L.atlas,plan:H(Lraw),three:T.REVISION,excludedDetailedHouseIds:home.size,all,regions,tiles,
 notes:['Coverage and visual comparability require actual Standard live exact rows and full opaque scene.','Descriptive region splits X=−28 km/+40 km, not official county borders.','No role storage emitted to playable content.']};
write(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({all,regions},null,2));
