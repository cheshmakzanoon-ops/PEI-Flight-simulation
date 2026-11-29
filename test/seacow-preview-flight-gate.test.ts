import assert from 'node:assert/strict';
import test from 'node:test';
import {MaterialFlightGate} from '../src/render/seacow-clay-preview/flight-gate.ts';
const receiver={},material={};
const valid={inSupportedDispatchOrFlight:true,validatedStockReceiver:receiver,linkedMaterial:material,contextHealthy:true};
test('late readiness never changes the just-started or already flying surface',()=>{
 const g=new MaterialFlightGate();
 g.dispatchShown({...valid,linkedMaterial:undefined});
 assert.equal(g.begin(valid),false);
 assert.equal(g.begin(valid),false);
 assert.equal(g.canDraw(valid),false);
});
test('ready ordinary frame chooses only the same native owner',()=>{
 const g=new MaterialFlightGate();g.dispatchShown(valid);
 assert.equal(g.begin(valid),true); assert.equal(g.canDraw(valid),true);
 assert.equal(g.canDraw({...valid,validatedStockReceiver:{}}),false);
 assert.equal(g.canDraw(valid),false);
});
test('healthy field can be selected only after a fresh ready screen',()=>{
 const g=new MaterialFlightGate();g.dispatchShown(valid);
 assert.equal(g.begin({...valid,contextHealthy:false}),false);assert.equal(g.canDraw(valid),false);
 g.dispatchShown(valid);assert.equal(g.begin(valid),true);
 g.clear();assert.equal(g.canDraw(valid),false);
});
test('old validation does not survive an option activation/camera conflict',()=>{
 const g=new MaterialFlightGate();g.dispatchShown(valid);
 assert.equal(g.begin(valid),true);
 assert.equal(g.canDraw({...valid,inSupportedDispatchOrFlight:false}),false);
 assert.equal(g.canDraw(valid),false);
});
