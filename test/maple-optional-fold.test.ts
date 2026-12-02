import {test}from'node:test';import assert from'node:assert/strict';
import{makeOptionalFoldSeat}from'../src/render/maple-lane/fold-frontage/optional-fold-seat.ts';
const tick=()=>new Promise(a=>setImmediate(a));
const kit=()=>{let disposed=0,ok=true;return {asset:{valid:()=>ok,value:{seated:true},dispose:()=>{disposed++}},calls:()=>disposed,fail:()=>{ok=false}};};
test('pending or missing optional fold never activates after early real Begin',async()=>{
 const a=kit(),seat=makeOptionalFoldSeat(new AbortController().signal);let resolve;
 seat.warm(()=>true,()=>new Promise(x=>resolve=x));await tick();
 assert.equal(seat.begin(true),false);resolve(a.asset);await tick();
 assert.equal(seat.select(),undefined);assert.equal(a.calls(),1);
});
test('ready folds require original Q acceptance and hold one durable asset',async()=>{
 const a=kit(),x=makeOptionalFoldSeat(new AbortController().signal);
 x.warm(()=>true,async()=>a.asset);await tick();assert.equal(x.begin(false),false);assert.equal(a.calls(),1);
 const b=kit(),y=makeOptionalFoldSeat(new AbortController().signal);
 y.warm(()=>true,async()=>b.asset);await tick();assert.equal(y.begin(true),true);
 assert.equal(y.select(),b.asset.value);b.fail();assert.equal(y.select(),undefined);
 assert.equal(y.select(),undefined);assert.equal(b.calls(),1);
});
test('parent expiry closes optional geometry exactly once',async()=>{
 const a=kit(),p=new AbortController(),seat=makeOptionalFoldSeat(p.signal);
 seat.warm(()=>true,async()=>a.asset);await tick();assert.equal(seat.begin(true),true);
 p.abort();seat.close();assert.equal(a.calls(),1);assert.equal(seat.select(),undefined);
});
