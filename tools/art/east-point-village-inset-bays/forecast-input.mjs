import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sealedOriginal,makeStudy,chartPoint} from './east-bays.ts';
const C=resolve(process.argv[2]);const o=await sealedOriginal(read('ORIGINAL.json')), {face,authored:a,geometry}=makeStudy(o);
process.chdir(C);
const old=await import(pathToFileURL(resolve('tools/art/east-point-measured-roofs/rim/stock-owner.mjs')).href);
assert.equal(old.proof.full.position,o.lanes.position.whole);
const spans=[[10770,10776],[10776,10782]];
const chart=face.map(f=>f.openings.map(x=>{
 const p=[(x.outer[0]+x.outer[1])/2,(x.outer[2]+x.outer[3])/2];
 const b=x.outer;
 return {role:x.role,depth:x.depth,p:[chartPoint(f,...p,0),chartPoint(f,...p,x.depth)],
  mouth:[[b[0],b[2]],[b[1],b[2]],[b[1],b[3]],[b[0],b[3]]].map(p=>chartPoint(f,...p,0))};
})).flat();
const roof=JSON.parse(read('tools/qa/east-point-village-roof/native-receipt.json')).frames.slice(0,2).map(x=>x.score.boxes);
console.log(JSON.stringify({model:o.model,anchor:o.local,eyes:o.archivedEyes,spans,protectiveRoofBoxes:roof,
 old:Array.from(old.shapes.position.array),candidate:Array.from(a.position),parts:a.parts,chart}));
