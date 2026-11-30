import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
const issued=read('reference/ISSUED.json');
const H=b=>createHash('sha256').update(b).digest('hex');
assert.equal(H(issued),'90c842e4b555ca95f83873bc98586589051599932b87278cdd2f6cf202594348');
const g=JSON.parse(issued),shapes=[[1.25,1.65,.78,.74],[1.75,1.55,.79,.74],[1.40,2.35,.78,.36]];
const map={position:3,normal:3,uv:2,color:3,contactRole:1};
const pins=g.set.map((p,i)=>{
 const span=p.stationRange,profile=[...span,...shapes[i].slice(0,2)],tips=shapes[i].slice(2);
 assert.equal(p.vertices,[462,612,426][i]);assert.equal(p.capVertices,[150,216,138][i]);
 const lanes=Object.entries(map).map(([key,width])=>{
  const a=read('reference/run-'+i+'.'+key+'.f32'),sha=H(a),v=p.initialLaneVersions[key];
  assert.equal(p.vertices*width*4,a.length);assert.equal(sha,p.laneDigests[key]);assert.equal(v,+(key==='normal'));
  return {key,width,version:v,sha};
 });
 return {vertices:p.vertices,cap:p.capVertices,profile,tips,lanes};
});
const ff=(v)=>JSON.stringify(v,null,2);
assert.equal(g.source,'0bdf76ca639800d0b47e941bc6d7be0a2dfe9ec748494ea0010a96c9d40d9280');
assert.equal(g.grade,'c81e74d9f28fce76389e3c25e022394d5ba662d61bfd77fbe5c8cbda10884019');
assert(process.argv[2]);
write(process.argv[2],'/\u002a Exact Q733 real CPU re-emission. Not a renderer/program authorization. \u002a/\nexport const CPU_GROUP='+ff(g.originalGroup)+' as const;\nexport const ISSUED='+ff(pins)+' as const;\n',{flag:'wx'});
