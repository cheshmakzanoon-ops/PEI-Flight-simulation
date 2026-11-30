import {test} from 'node:test';
import {readFileSync as read} from 'node:fs';
import {ok,equal} from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareFacadeProfileRowAccess} from './facade-profile-reader.ts';
const root=new URL('./BAKED/',import.meta.url),m=JSON.parse(read(new URL('profiles.json',root))),
 pack=read(new URL('profiles.pack',root)),h=data=>createHash('sha256').update(data).digest('hex');
const make=p=>({p,v:{id:p.id,sha256:p.sourceTile,count:p.records},b:Uint8Array.from(pack.subarray(p.offset,p.offset+p.bytes)).buffer});
test('all 295 exact compressed chunks decode against source-row indices',async()=>{
 equal(h(pack),m.sha256);let offset=0,total=0,eligible=0;
 for(const p of m.countByTile){
  equal(p.offset,offset);offset+=p.bytes;
  const a=make(p),d=await prepareFacadeProfileRowAccess(a.v,a.p,a.b);ok(d);
  total+=d.recordCount;
  for(let i=0;i<d.recordCount;i++)if(d.row(i))eligible++;
  equal(d.row(-1),undefined);equal(d.row(d.recordCount),undefined);
 }
 equal(offset,pack.length);equal(total,m.records);equal(eligible,total-m.counts.hold);
});
test('stale source, swapped bytes, altered count or canceled read give no design rows',async()=>{
 const a=make(m.countByTile.find(t=>t.id==='q032122'));
 equal(await prepareFacadeProfileRowAccess({...a.v,sha256:'0'.repeat(64)},a.p,a.b),undefined);
 const flip=a.b.slice(0);new Uint8Array(flip)[0]^=1;
 equal(await prepareFacadeProfileRowAccess(a.v,a.p,flip),undefined);
 equal(await prepareFacadeProfileRowAccess(a.v,{...a.p,records:a.p.records-1},a.b),undefined);
 const abort=new AbortController();abort.abort();equal(await prepareFacadeProfileRowAccess(a.v,a.p,a.b,abort.signal),undefined);
});
