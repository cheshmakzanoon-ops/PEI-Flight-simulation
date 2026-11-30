import test from 'node:test';
import assert from 'node:assert/strict';
import {DetailPacks,type FetchDetailRange}from'../src/render/detail-packs.ts';
const pack={file:'imagery.pack',bytes:8};
const A={offset:0,bytes:2},B={offset:2,bytes:2},C={offset:4,bytes:2};
const data=Uint8Array.from([0,1,2,3,4,5,6,7]);
const coverage=async()=>{await Promise.resolve();await Promise.resolve();};
type Response0=Awaited<ReturnType<FetchDetailRange>>;
function gates(){
 const jobs:Array<{name:string;header:string;accept:(v:Response0)=>void;reject:(x:Error)=>void}>=[];
 const p=new DetailPacks((name,header)=>new Promise((accept,reject)=>jobs.push({name,header,accept,reject})));
 return {jobs,p};
}
const full=()=>({res:{status:200,headers:new Headers},body:data.slice().buffer});
const part=(from:number,to:number,range='bytes '+from+'-'+to+'/8')=>({
 res:{status:206,headers:new Headers({'Content-Range':range})},body:data.slice(from,to+1).buffer,
});
test('temporary unknown pack failure releases only one replacement probe and prevents duplicate full transfer',async()=>{
 const {jobs,p}=gates();
 const interrupted=p.bytes(pack,A),seen=assert.rejects(interrupted,/interrupted/);
 const b=p.bytes(pack,B),c=p.bytes(pack,C);
 assert.equal(jobs.length,1);jobs[0].reject(Error('interrupted'));
 await seen;await coverage();
 assert.equal(jobs.length,2);assert.equal(jobs[1].header,'bytes=2-3');
 jobs[1].accept(full());
 assert.deepEqual([...new Uint8Array(await b)],[2,3]);
 assert.deepEqual([...new Uint8Array(await c)],[4,5]);
 assert.deepEqual([...new Uint8Array(await p.bytes(pack,A))],[0,1]);
 assert.equal(jobs.length,2);
});
test('first exact 206 opens healthy range concurrency; valid range uses original framing',async()=>{
 const {jobs,p}=gates(),a=p.bytes(pack,A),b=p.bytes(pack,B),c=p.bytes(pack,C);
 assert.equal(jobs.length,1);jobs[0].accept(part(0,1));await a;await coverage();
 assert.equal(jobs.length,3);
 assert.deepEqual(jobs.slice(1).map(x=>x.header),['bytes=2-3','bytes=4-5']);
 jobs[1].accept(part(2,3));jobs[2].accept(part(4,5));
 await Promise.all([b,c]);
});
test('false 206 cannot establish ability or be returned; each original waiter remains independently bounded',async()=>{
 const {jobs,p}=gates(),a=p.bytes(pack,A),seen=assert.rejects(a,/Invalid detail pack response/);
 const b=p.bytes(pack,B),c=p.bytes(pack,C);
 jobs[0].accept(part(0,1,'bytes 0-1/999'));
 await seen;await coverage();
 assert.equal(jobs.length,2);jobs[1].accept(part(2,3));await b;await coverage();
 assert.equal(jobs.length,3);jobs[2].accept(part(4,5));await c;
});
test('ordinary 200-only endpoint still shares one whole body across slices and returns independent ownership',async()=>{
 const {jobs,p}=gates(),a=p.bytes(pack,A),b=p.bytes(pack,B);
 assert.equal(jobs.length,1);jobs[0].accept(full());
 const x=new Uint8Array(await a),y=new Uint8Array(await b);
 x[0]=88;assert.deepEqual([...y],[2,3]);assert.equal((new Uint8Array(await p.bytes(pack,A)))[0],0);
 assert.equal(jobs.length,1);
});
test('no unsafe range arithmetic or scope spill and different packs are independent',async()=>{
 const {jobs,p}=gates();
 await assert.rejects(p.bytes(pack,{offset:Number.MAX_SAFE_INTEGER,bytes:4}),/Invalid/);
 await assert.rejects(p.bytes(pack,{offset:-1,bytes:2}),/Invalid/);
 await assert.rejects(p.bytes(pack,{offset:7,bytes:2}),/Invalid/);
 assert.equal(jobs.length,0);
 const a=p.bytes(pack,A),b=p.bytes({file:'other.pack',bytes:8},A);
 assert.deepEqual(jobs.map(x=>x.name),['imagery.pack','other.pack']);
 jobs[0].accept(full());jobs[1].accept(full());
 await Promise.all([a,b]);
});
