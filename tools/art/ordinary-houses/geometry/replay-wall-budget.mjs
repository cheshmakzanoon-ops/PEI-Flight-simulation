import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {ordinaryWallBudget} from './wall-budget.ts';
const walls=JSON.parse(read(process.argv[2])).details,where=process.argv[3],modes=[];
for(const shape of ['1200x760','1280x720']){
 const [width,height]=shape.split('x').map(Number),q=JSON.parse(read(join(where,'lifecycle-result-'+shape,'receipt.json'))),p=q.actualPair;
 assert(q.complete&&p.mounted&&p.ground==='ready');
 const lens={width,height,eye:p.position,projection:p.projection,view:p.inverse};
 const measured=ordinaryWallBudget(walls,lens),tiny=ordinaryWallBudget(walls,lens,new Set(),{extraTriangles:5,owners:2,enterPixels:5,keepPixels:4});
 assert(measured.extraTriangles<=12000&&measured.owners<=18&&tiny.extraTriangles<=5);
 assert.deepEqual(ordinaryWallBudget([...walls].reverse(),lens),measured);
 assert(measured.selected.length>0);
 modes.push({shape,poseDistance:p.d,eligible:measured.eligible,selectedWalls:measured.selected.length,owners:measured.owners,
  extraTriangles:measured.extraTriangles,smallestSelectedOpeningPixels:Math.min(...measured.selected.map(x=>x.pixels)),selection:measured.selected});
}
console.log(JSON.stringify({scope:'CPU projected priority/geometry budget using real old camera matrices. Projection does not prove visibility or performance; nothing rendered.',modes},null,2));
