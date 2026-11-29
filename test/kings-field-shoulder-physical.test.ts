import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../tools/art/kings-field-shoulder/physical/',import.meta.url);
const bin=(n:string)=>readFileSync(new URL(n,root));
const j=(n:string)=>JSON.parse(bin(n).toString());
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('checked contact fixture retains all original core/edge states and continued ownership',()=>{
 const data=bin('native-receipt.json'),review=j('KINGS-COUPLED-NATIVE-REVIEW.json'),v=JSON.parse(data.toString());
 assert.equal(sha(data),review.typedNativeReceiptSHA256);assert.equal(sha(bin('height.ts')),j('independent-step.json').lookupSHA256);
 assert.deepEqual(v.errors,[]);assert.equal(v.passed,true);const f=v.results[0];assert.deepEqual(f.prev,f.back);assert.deepEqual(f.st,f.returned);
 assert.deepEqual(review.physicalKinds,{collar:7,transition:7,core:7,nearExterior:2,water:1,dispatchLocator:1,runway:1});
 assert.ok(review.actualMaximumErrorsM.transitionY<1e-10&&review.actualMaximumErrorsM.coreY<1e-10);
 assert.equal(review.gearCases.length,3);for(const c of review.gearCases){assert.equal(c.statusStock,'flying');assert.equal(c.statusMeasured,'stopped');assert.ok(c.gearErrorM<1e-10);}
 assert.deepEqual(review.controlledLOD.levels,[112,56,112]);assert.ok(review.controlledLOD.observedPlaneAdvanceM>=9&&review.movingNativeFrames>=12);
});
