import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write}from'node:fs';
import {resolve}from'node:path';
import {pathToFileURL}from'node:url';
import {createHash}from'node:crypto';
import {gunzipSync as gunzip}from'node:zlib';
import {estimateFrontage as estimate}from'./frontage-wide.ts';

const [repo,out]=process.argv.slice(2),world=file=>read(resolve(repo,'public/world',file));
const H=x=>createHash('sha256').update(x).digest('hex');
const sources={aeb:'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557',
 nrn:'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1'};
const imp=f=>import(pathToFileURL(resolve(repo,'src',f)));
const [{project},{HOME_FORMS}]=await Promise.all([imp('sim/geo.ts'),imp('render/home-envelopes.generated.ts')]);
const home=new Set(Object.entries(HOME_FORMS).flatMap(([tile,rows])=>rows.map(r=>tile+'/'+r[0])));
assert.equal(home.size,928);
const P=(x,z)=>({x:Math.round(x*1000)/1000,z:Math.round(z*1000)/1000});
const point=(lon,lat)=>{const q=project(lon,lat);return P(q.x,q.z);};
const CELL=64,boundary=48;
const key=(x,z)=>(x+4096)*8192+z+4096;
const cover=(box,func)=>{
 const [x0,z0,x1,z1]=box.map(v=>Math.floor(v/CELL));
 assert(x1-x0<=800&&z1-z0<=800&&Math.min(x0,z0)>=-4095&&Math.max(x1,z1)<=4095);
 for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)func(key(x,z));
};
const store=(grid,box,o)=>cover(box,k=>{const list=grid.get(k);if(list)list.push(o);else grid.set(k,[o]);});
const nearby=(grid,box)=>{
 const set=new Set();cover(box,k=>{for(const o of grid.get(k)??[])set.add(o);});
 return [...set];
};
const buildGrid=new Map(),roadGrid=new Map();
const roadData=gunzip(world('roads.bin.gz'));
assert.equal(H(roadData),sources.nrn);
assert.equal(roadData.readUInt32BE(0),0x50454952);
const totalRoad=roadData.readUInt32BE(6);assert.equal(totalRoad,19465);
let at=10;
for(let j=0;j<totalRoad;j++){
 const n=roadData.readUInt16BE(at),f=roadData[at+2];at+=3;assert(n>=2&&f<=31);
 let a;
 for(let i=0;i<n;i++,at+=8){
  const b=point(roadData.readUInt32BE(at)/100000-65,roadData.readUInt32BE(at+4)/100000+45);
  if(a&&(f&8)&&!(f&16)&&i!==0){const road={a,b,ordinal:j,paved:true,deck:false};
   store(roadGrid,[Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)],road);}
  a=b;
 }
}
assert.equal(at,roadData.length);
const a=JSON.parse(world('buildings/index.json')),pack=world('buildings/'+a.file);
assert.equal(H(pack),sources.aeb);assert.equal(a.tiles.length,295);
const rows=[];
const boxOf=ring=>[Math.min(...ring.map(p=>p.x)),Math.min(...ring.map(p=>p.z)),Math.max(...ring.map(p=>p.x)),Math.max(...ring.map(p=>p.z))];
for(const tile of a.tiles){
 const bytes=pack.subarray(tile.offset,tile.offset+tile.bytes);
 assert.equal(H(bytes),tile.sha256);const {features}=JSON.parse(gunzip(bytes));assert.equal(features.length,tile.count);
 for(const [i,f] of features.entries()){
  if(f.footprint?.length<3||!f.footprint?.length)continue;
  const ring=f.footprint.map(([l,a])=>point(l,a)),box=boxOf(ring),id=tile.id+'/'+i;
  const row={ring,box,id,tile:tile.id,eligible:ring.length>=4&&ring.length<=24&&!f.holes?.length&&!home.has(id)};
  rows.push(row);store(buildGrid,box,row);
 }
}
assert.equal(rows.length,85866);
const tally={},bins=Object.fromEntries(['wn','ce','ea'].map(x=>[x,{total:0,eligible:0,probe:0,classified:0}]));let hits=0;
const trials=[];
for(const r of rows){
 const [x,z,X,Z]=r.box,near=[x-boundary,z-boundary,X+boundary,Z+boundary];
 // Descriptive thirds by projected x, not official county boundaries.
 const locale=x/1000<-28?'wn':x/1000>=40?'ea':'ce',q=bins[locale];q.total++;
 if(!r.eligible)continue;q.eligible++;
 const roads=nearby(roadGrid,near);
 if(!roads.length)continue;q.probe++;
 const neighbors=nearby(buildGrid,near);
 const item=estimate(r,roads,neighbors);
 if(item){hits++;q.classified++;const group=tally[r.tile]??={seen:0};
  group.seen++;if(trials.length<48&&item.nearM>=7&&item.farM<=19)trials.push([r.id,item.edge,item.ordinal,Math.round(item.aligned*10000)/10000]);
 }
}
const report={scope:'second conservative closed-corridor scope; signed source-wide material direction feasibility; minHeight is the lowest measured roof return, not raised foundation, no visual assurance, survey, address or actual entrance, no game load',
 base:'cc405e1577828a985c0aa0ca02430b486bc60237',digest:sources,buildings:rows.length,roads:totalRoad,originalDetailedGroupsForcedOff:home.size,
 projection:'Existing shipped local tangent, quantized to 1mm only for planning. Original geometry/road width may differ from as-built.',
 bins,qualified:hits,tiles:Object.keys(tally).length,firstInternalDiagnosticExamples:trials,tileCounts:tally};
write(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report.bins,null,2));
