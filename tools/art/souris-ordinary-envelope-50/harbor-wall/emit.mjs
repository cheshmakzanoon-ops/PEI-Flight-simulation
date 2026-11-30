import {readFileSync as read,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {authorPartialWall} from './src/partial-wall.ts';
import {OPENINGS,RECESS} from './src/specimen.ts';
const a=await authorPartialWall({position:read('bank/q.position'),index:read('bank/q.index'),roof:read('bank/q.topFlag')});
const hash=b=>createHash('sha256').update(b).digest('hex');
const out=Object.fromEntries([...Object.entries(a.geometry.attributes),['old-residual-index',a.complement]].map(([k,v])=>[k+'.bin',Buffer.from(v.array.buffer,v.array.byteOffset,v.array.byteLength)]));
const proof={...a.report,parentArt:'tools/art/souris-ordinary-envelope-50',oneOpaqueDrawIntent:true,
  boolMount:false,sharedGlassDepthM:RECESS,knownAuthoredOpenings:OPENINGS.filter(o=>o.side===4).length,
  material:'Opaque matte grouping with physical openings; no inherited photograph or exact studio material',
  lanes:Object.fromEntries(Object.entries(out).map(([k,v])=>[k,{bytes:v.length,sha256:hash(v)}]))};
out['HARBOR-FACADE.json']=Buffer.from(JSON.stringify(proof,null,2)+'\n');
const mode=process.argv[2];
if(mode==='--write'){
 assert.deepEqual(readdirSync('out'),[]);
 for(const [k,v]of Object.entries(out))writeFileSync('out/'+k,v,{flag:'wx'});
}else if(mode==='--verify'){
 assert.deepEqual(readdirSync('out').sort(),Object.keys(out).sort());
 for(const [k,v]of Object.entries(out))assert.deepEqual(read('out/'+k),v);
}else throw Error('Choose --write or --verify');
a.geometry.dispose();a.material.dispose();
console.log(JSON.stringify({scope:proof.scope,triangles:proof.triangles,sides:proof.onlySides,cut:proof.retired,
  originalRemaining:out['old-residual-index.bin'].length/2,openings:proof.knownAuthoredOpenings,
  maxPerimeterGapM:Math.max(...proof.coveredOriginalPerimeter.map(x=>x.maxModeledGapM)),reportSHA:hash(out['HARBOR-FACADE.json'])}));
