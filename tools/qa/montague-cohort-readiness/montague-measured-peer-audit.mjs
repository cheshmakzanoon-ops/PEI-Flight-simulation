/** Read-only comparison of the ordinary signed building emitters with the
 * exact existing stock and previously shipped measured terrain. No render. */
import assert from 'node:assert/strict';
import {pathToFileURL as URL} from 'node:url';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
const [R,E]=process.argv.slice(2);
const m=async o=>import(URL(R+'/src/'+o).href);
const sha=x=>createHash('sha256').update(x).digest('hex');
const {t,c}=await import(URL(E+'/review/source-screen.mjs').href);
const {Terrain}=await m('sim/terrain.ts');
const {loadMontagueFoundation}=await m('sim/montague-foundation.ts');
const loaded=await loadMontagueFoundation('',async url=>{assert.equal(url,'montague/v0/foundation.preview.gz');return new Response(read(R+'/public/world/'+url))});
assert(loaded);
const p=new Terrain(t.spec,t.samples,[loaded.ground]),G=p.coastalGrids[0];
const span=a=>[Math.min(...a),Math.max(...a)];
const f32=x=>Float32Array.from(x);
const shaArray=q=>sha(new Uint8Array(q.buffer,q.byteOffset,q.byteLength));
const cases=[];
function group(a){
 return Object.fromEntries([...new Set(a.map(q=>q[8]))].sort((a,b)=>a-b).map(role=>[role,a.filter(q=>q[8]===role)]));
}
for(const [fn,exportName,modelName] of [
 ['montague-hall','emitMontagueHall','MONTAGUE_HALL'],
 ['montague-macdonald','emitMacdonaldShell','MONTAGUE_MACDONALD']]){
 const emitter=(await m('render/'+fn+'.ts'))[exportName],plan=(await m('render/'+fn+'.generated.ts'))[modelName];
 const result=[t,p].map(T=>{
  const rows=[],gs=[];
  emitter(plan,(x,z)=>{gs.push([x,z,T.meshElevation(x,z)]);return T.meshElevation(x,z)},(v,y,col,u,w,role,style)=>{
   rows.push([v.x,y,v.z,col.r,col.g,col.b,u,w,role,style]);
  });
  return {rows,gs,sum:shaArray(f32(rows.flat()))};
 });
 const [a,b]=result;const g=[group(a.rows),group(b.rows)],ground=[];
 assert(a.gs.length===b.gs.length);
 for(let i=0;i<a.gs.length;i++){
  const [x,z,y]=a.gs[i],v=b.gs[i];
  assert(x===v[0]&&z===v[1]);
  ground.push(v[2]-y);
 }
 const compare=Object.fromEntries([...new Set([...Object.keys(g[0]),...Object.keys(g[1])])].sort((a,b)=>+a-+b).map(k=>{
  const cis=g[0][k]??[],cco=g[1][k]??[],sameN=cis.length===cco.length;
  const sameXZ=sameN&&cis.every((q,i)=>q[0]===cco[i][0]&&q[2]===cco[i][2]);
  return [k,{old:cis.length,preview:cco.length,
   identicalF32Words:shaArray(f32(cis.flat()))===shaArray(f32(cco.flat())),
   sameOrderedXZ:sameXZ,
   sameXZdeltaY:sameXZ&&cis.length?span(cis.map((q,i)=>cco[i][1]-q[1])):null}];
 }));
 const bounds=result.map(({rows})=>[0,1,2].map(i=>span(rows.map(a=>a[i]))));
 const matchesRowsAtSameOrdinal=a.rows.filter((q,i)=>b.rows[i]?.every((v,j)=>Math.fround(v)===Math.fround(q[j]))).length;
 cases.push({actor:fn,tile:plan.tile,ordinal:plan.ordinal,groundSamples:ground.length,changedGroundSamples:ground.filter(x=>x!==0).length,
  originalToPreviewGroundDeltaM:span(ground),oldVertices:a.rows.length,previewVertices:b.rows.length,unchangedRowsAtSameOrdinal:matchesRowsAtSameOrdinal,
  orderedF32EmitterSHA:[a.sum,b.sum],bounds,roles:compare});
}
assert(cases[0].oldVertices===1935&&cases[0].previewVertices===1935&&cases[1].oldVertices===3657&&cases[1].previewVertices===3111);
console.log(JSON.stringify({scope:'Source-only old/preview direct Montague primary object emissions. No normal, tiles, optical pixels or alternate ground treatment. Existing other East/West coastal packs are far outside these same footprint inputs.',
 measuredGradeExtent:[G.x0,G.z0,G.x1,G.z1],cases},null,2));
