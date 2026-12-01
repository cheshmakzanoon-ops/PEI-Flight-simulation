import assert from 'node:assert/strict';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {REVISION} from 'three';
import {assemble} from './architecture.ts';
const h=b=>createHash('sha256').update(b).digest('hex');
const raw=gunzipSync(r(new URL('source-original-57.json.gz',import.meta.url)));
assert.equal(h(raw),'0f3723c034709791d3dbb0c8fa9627169ba415bdf91fd65b88db7c482733c795');
const {ver,tile,owner,origin,shell,grade}=JSON.parse(raw.toString('utf8'),(_k,v)=>v==='negative-zero'?-0:v);
assert.equal(ver,1);assert.equal(tile,'q12000111');assert.equal(shell.ordinal,57);assert.equal(REVISION,'187');
const lookup=new Map(grade.map(([x,z,y])=>[`${x},${z}`,y])),checked=new Set();
const model=assemble({...shell,grade:(x,z)=>{
 const id=`${x},${z}`,y=lookup.get(id);assert(Number.isFinite(y));checked.add(id);return y;
}});
assert.equal(model.bank.length,10);
assert.equal(checked.size,lookup.size);
const roles={body:0,trim:3,reveal:4,pane:5,door:7,cornice:6};
const b={position:[],normal:[],color:[],uv:[],topFlag:[],homeFinish:[],facadeStyle:[]};
let openings=0,cornices=0;
for(const wall of model.wall){
 const height=Math.max(...wall.chart.vertices.map(p=>p[1]))-Math.min(...wall.chart.vertices.map(p=>p[1]));
 for(const o of wall.opening)o.kind==='crown'?cornices++:openings++;
 for(const s of wall.tri){
  assert.equal(s.owner,owner);assert(s.role in roles);
  for(const [i,q]of s.p.entries()){
   b.position.push(...q.map((t,k)=>t-origin[k]));
   b.normal.push(...s.n);b.color.push(...s.c);b.uv.push(...s.uv[i]);b.topFlag.push(0);
   b.homeFinish.push(roles[s.role],.23,height,0);b.facadeStyle.push(0);
  }
 }
}
assert.deepEqual([openings,cornices,b.topFlag.length],[91,8,4824]);
const out=Buffer.concat(Object.entries(b).map(([name,v])=>Buffer.from((name==='facadeStyle'?Uint8Array.from(v):Float32Array.from(v)).buffer)));
assert.equal(h(out),'584e06ef50cb254d0f08e3cda5b364d363ab082bbffb6c8bbd7df7d97f85bda8');
const zipped=execFileSync('gzip',['-n','-9','-c'],{input:out,maxBuffer:out.length});
assert.equal(h(zipped),'888c118f35cab26ba572c90a0f202791c418a474bf34e5bca5f70bd0207a6939');
assert.ok(process.argv[2],'Supply a new output filename');
w(process.argv[2],zipped,{flag:'wx'});
console.log('Exact detached /57 asset, 4,824 vertices, 91 backed openings and eight inset cornices; no runtime changes.');
