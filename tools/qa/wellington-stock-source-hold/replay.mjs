import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const src=resolve(process.argv[2]??'.'), here=fileURLToPath(new URL('.',import.meta.url));
const read=name=>JSON.parse(readFileSync(join(here,name),'utf8'));
const base=read('cpu-stock.json'),alt=read('cpu-alternate.json'),words=read('uv-word-diff.json'),r=read('dispatch-held.json'),p=read('original-q.json');
const tmp=mkdtempSync(join(tmpdir(),'wellington-uv-replay-'));
try {
 const run=(delta,form)=>{
  const target=join(tmp,String(delta)+'-'+form);
  const s=spawnSync(process.execPath,[join(here,'uv-profile.mjs'),src,join(here,'PRELOCK.json'),target,String(delta),form],{encoding:'utf8'});
  assert.equal(s.status,0,s.stderr);
  return {profile:JSON.parse(s.stdout),raw:readFileSync(target+'.uv')};
 };
 const a=run(0,'literal'),b=run(1,'literal');
 assert.deepEqual(a.profile,base);assert.deepEqual(b.profile,alt);
 for(const [i,q] of [[0,a],[1,b],[-1,run(-1,'literal')]])assert.deepEqual(run(i,'direct').raw,q.raw);
 const changed=[];
 for(let i=0;i<a.raw.length/4;i++){
  const j=i*4,u=a.raw.readUInt32LE(j),v=b.raw.readUInt32LE(j);
  if(u===v)continue;
  const x=a.raw.readFloatLE(j),y=b.raw.readFloatLE(j);
  changed.push({floatIndex:i,vertex:Math.floor(i/2),axis:i%2?'v':'u',stock:x,alternate:y,delta:y-x,
    bits:[u.toString(16).padStart(8,'0'),v.toString(16).padStart(8,'0')]});
 }
 assert.deepEqual(changed,words.changed);assert.equal(changed.length,90);
 assert.equal(Math.max(...changed.map(q=>Math.abs(q.delta))),words.maxAbsM);
 assert.deepEqual(Object.keys(r.cuts),[]);assert.deepEqual(Object.keys(r.transport),[]);
 assert.deepEqual(r.dispatch.ownerMesh.matrix,base.matrix);
 assert.deepEqual([r.dispatch.x,r.dispatch.y,r.dispatch.z],alt.spawn);
 assert.deepEqual(r.dispatch.oldProgramSource.hashes,{...alt.lanes,...p.shaders});
 assert.notEqual(p.attributes.uv.digest,b.profile.lanes.uv);
 for(const [k,lane] of Object.entries(p.attributes))if(k!=='uv')assert.equal(lane.digest,b.profile.lanes[k]);
 console.log('Verified: 90 of 49,794 UV words differ; max absolute difference '+words.maxAbsM+' UV units. The native test remains held before Begin.');
} finally {rmSync(tmp,{recursive:true,force:true});}
