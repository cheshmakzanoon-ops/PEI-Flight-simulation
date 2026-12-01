/** Rebuild the checked Souris wall model without a browser or a network. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {REVISION} from 'three';
import {drawBlock,families} from './block.ts';
const sha=b=>createHash('sha256').update(b).digest('hex');
const seed=gunzipSync(readFileSync(new URL('source-shells.json.gz',import.meta.url)));
assert.equal(sha(seed),'1b5b144c4e4d781c628c1375db81784c49f94ed3aa372ba675a7ece6d6d5a0b0','signed source anchors changed');
const target='84871774ed2e4f0095159da1c5a86df674bd39ca514372c2e3c325b3c5bf9f46';
const {schema,rows,grades,origin}=JSON.parse(seed.toString('utf8'));
assert.equal(REVISION,'187');assert.equal(schema,1);
const [x,y,z]=origin,traffic=new Map(grades.map(([a,b,c])=>[`${a},${b}`,c])),used=new Set();
assert.equal(traffic.size,grades.length);
const grade=(a,b)=>{
 const k=`${a},${b}`,height=traffic.get(k);assert.ok(Number.isFinite(height),k);used.add(k);return height;
};
const shape=drawBlock(rows.map(s=>({...s,grade})));
assert.equal(used.size,traffic.size);
const roles={body:0,joinery:3,reveal:4,glass:5,door:7};
const fields={position:[],normal:[],color:[],uv:[],topFlag:[],homeFinish:[],facadeStyle:[]};
let walls=0,apertures=0;
for(const [i,q] of rows.entries()){
 const row=shape.rows[i];
 assert.equal(row.ordinal,q.ordinal);
 const wallGeometry=shape.tri.filter(t=>t.owner===q.owner&&t.wall!==undefined);
 for(const [j,chart] of row.walls.entries()){
  assert.equal(chart.start,q.first+j*6);
  assert.ok(chart.start+6<=q.last);
  const candidates=wallGeometry.filter(t=>t.wall===j);
  assert.ok(candidates.length>0);
  const top=Math.min(chart.outer[1][1],chart.outer[2][1])-Math.min(...chart.grade);
  assert.ok(top>2&&top<16);walls++;apertures+=chart.holes.length;
  for(const t of candidates){
   assert.ok(t.role in roles);
   for(const [k,p] of t.p.entries()){
    fields.position.push(p[0]-x,p[1]-y,p[2]-z);
    fields.normal.push(...t.n);fields.color.push(...t.c);
    fields.uv.push(...t.uv[k]);fields.topFlag.push(0);
    fields.homeFinish.push(roles[t.role],families[q.ordinal].lap,top,0);fields.facadeStyle.push(0);
   }
  }
 }
}
assert.equal(walls,35);assert.equal(apertures,66);assert.equal(fields.topFlag.length,8322);
const bins=Object.entries(fields).map(([k,a])=>Buffer.from((k==='facadeStyle'?Uint8Array.from(a):Float32Array.from(a)).buffer));
const out=Buffer.concat(bins);
assert.equal(out.byteLength,540930);
assert.equal(sha(out),target,'authored GPU bytes changed; do not overwrite the signed model');
const compressed=execFileSync('gzip',['-n','-9','-c'],{input:out,maxBuffer:out.length});
assert.equal(sha(compressed),'bc01fd24175febbd4e20a2b68678b0f34602fbfdb3198ea3d645894ddaedfe9b','GNU gzip 1.13-compatible transport required');
assert.equal(sha(gunzipSync(compressed)),target);
const p=process.argv[2];
if(!p)throw Error('Supply a new output filename for the compressed asset');
writeFileSync(p,compressed,{flag:'wx'});
console.log(`${walls} walls, ${apertures} backed openings, ${fields.topFlag.length} art vertices; SHA256 ${target}`);
