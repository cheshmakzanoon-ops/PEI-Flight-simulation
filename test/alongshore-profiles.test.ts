import assert from 'node:assert/strict';
import test from 'node:test';
import { strongestAlongshoreBand } from '../tools/geodata/cancoast-headlands/alongshore-profile-cells.ts';

const rules={minStockDryM:6,maxSurfaceAboveGroundM:1.1,minInlandSlopeMPerM:.23,minRisingSlopeMPerM:.55,
 minProfileWidthM:4,minReliefM:3,maxNativeSampleGapM:1.1,maxAlongStationGapM:2.2,maxAlongDriftMPerM:.6,
 maxAlongHeightDeltaM:.8,minimumContinuousAlongM:18};
const rows=(n:number,x=(i:number)=>0,h=(i:number)=>0)=>Array.from({length:n},(_,i)=>({
 alongM:i*2,
 cells:Array.from({length:8},(_,j)=>({inlandM:10+j+x(i),elevationM:2.0+j*.8+h(i),surfaceM:2.2+j*.8+h(i),
   stockDryM:8,supportsNativeSource:true})),
}));
test('measured profiles build an unbroken, bounded coastal reach',()=>{
 const o=strongestAlongshoreBand(rows(16,i=>i*.1,i=>i*.067),rules);
 assert.ok(o);
 assert.equal(o.lengthM,30);
 assert.equal(o.stations,16);
 assert.ok(o.minMeasuredReliefM>=3&&o.minMeasuredWidthM>=4);
});
test('missing whole station never bridges two seemingly adequate runs',()=>{
 const sample=rows(17);sample[8].cells=[];
 assert.equal(strongestAlongshoreBand(sample,rules),undefined);
});
test('neighboring long profiles cannot jump between far-inland faces',()=>{
 const o=strongestAlongshoreBand(rows(19,i=>i<9?0:6),rules);
 assert.ok(o);
 assert.deepEqual(o.along,[18,36]);
});
test('the presence of a tree-height sample breaks a bare-earth column',()=>{
 const sample=rows(17);
 for(const a of sample)a.cells[3].surfaceM+=2;
 assert.equal(strongestAlongshoreBand(sample,rules),undefined);
});
test('order and domain fail closed',()=>{
 const sample=rows(17);
 sample[3].alongM=sample[2].alongM;
 assert.throws(()=>strongestAlongshoreBand(sample,rules),RangeError);
});
