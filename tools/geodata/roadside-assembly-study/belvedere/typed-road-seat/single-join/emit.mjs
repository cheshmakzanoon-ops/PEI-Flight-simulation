import {readFileSync as read,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {prepareBelvedereWedge,pins} from './src/belvedere-wedge.ts';
const digest=x=>createHash('sha256').update(x).digest('hex');
const raw=k=>read(new URL('input/'+k,import.meta.url));
const proof=Object.fromEntries(Object.entries({
 'SEAT-WEDGE-OVERLAP.json':'8119fdf5bd10dc53d41608ae444beb7a46e3a601ac5c8883aae0d461f77b0f3c',
 'BENCH-NOTCH-RAY-TRACE.json':'adb4c663ecd958cbe71b1550a64258a6a93f49d363f74634df54ffcd1a0ff77c',
 'ACCEPTED-NEUTRAL-BENCH.json':'a33d464129cabeb766607f4413a9ec2332f29eb26182aa5d57345252761cbe32',
}).map(([k,h])=>{const a=raw(k);assert.equal(digest(a),h);return[k,JSON.parse(a)];}));
assert.equal(proof['BENCH-NOTCH-RAY-TRACE.json'].nativeReceipt,digest(raw('ACCEPTED-NEUTRAL-BENCH.json')));
assert.equal(proof['ACCEPTED-NEUTRAL-BENCH.json'].status,'complete-detached-geometry-only');
assert.equal(proof['ACCEPTED-NEUTRAL-BENCH.json'].measuredGameOrFlight,false);
const p=await prepareBelvedereWedge(Object.fromEntries(Object.keys(pins).map(k=>[k,raw(k)])));
const q=p.report.after, prior=proof['SEAT-WEDGE-OVERLAP.json'];
assert.equal(q.idealOld.areaM2,prior.wedgeExactModel.entireOldTile.sumActualOverlapM2);
assert.equal(q.idealFitted.areaM2,prior.wedgeExactModel.entireFittedTile.sumActualOverlapM2);
assert.equal(q.storedOld.intersections[0].triangle,prior.wedgeFloat32.entireOldTile.intersections[0][0]);
assert.equal(q.storedFitted.intersections[0].triangle,prior.wedgeFloat32.entireFittedTile.intersections[0][0]);
assert(Math.abs(q.storedFitted.areaM2-prior.wedgeFloat32.entireFittedTile.sumActualOverlapM2)<1e-12);
const payload=p.payload(),output={};
const lanes=Object.fromEntries(Object.entries(payload).map(([name,lane])=>{
 const file='wedge-'+name+'.bin',bytes=Buffer.from(lane.buffer);
 output[file]=bytes;
 return [name,{file,scalar:lane.constructor.name,bytes:bytes.byteLength,sha256:digest(bytes),normalized:name==='roadSurface'}];
}));
const combined=p.combined();
const combinedRecord=Object.fromEntries(Object.entries({...combined.attributes,index:combined.index}).map(([name,a])=>[
 name,{count:a.count,scalar:a.array.constructor.name,sha256:digest(Buffer.from(a.array.buffer)),normalized:a.normalized},
]));
output['WEDGE.json']=Buffer.from(JSON.stringify({...p.report,
 firstNativeBenchIsContextOnly:digest(raw('ACCEPTED-NEUTRAL-BENCH.json')),contactPlan:pins['SEAT-WEDGE-PLAN.json'],
 lanes,combinedRecord},null,2)+'\n');
const target=new URL('out/',import.meta.url),mode=process.argv[2];
assert.deepEqual(process.argv.slice(2),[mode]);
if(mode==='--emit'){
 assert.deepEqual(readdirSync(target),[]);
 for(const [file,byte]of Object.entries(output))writeFileSync(new URL(file,target),byte,{flag:'wx'});
}else if(mode==='--verify'){
 assert.deepEqual(readdirSync(target).sort(),Object.keys(output).sort());
 for(const [file,byte]of Object.entries(output))assert.deepEqual(read(new URL(file,target)),byte);
}else throw Error('Usage: node --experimental-transform-types emit.mjs --verify | --emit');
console.log(JSON.stringify({stage:'detached signed geometry only',mode,reportSha256:digest(output['WEDGE.json']),triangles:1,projectedIdealPlanM2:q.idealPlanAreaM2,
 representationOverlapM2:q.storedFitted.areaM2,fitExistingIndexPrefix:q.preservedPrefix.indices,newIndexSize:combined.index.count}));
