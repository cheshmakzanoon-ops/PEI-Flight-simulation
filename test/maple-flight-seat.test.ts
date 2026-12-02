import{test}from'node:test';import assert from'node:assert/strict';
import{makeMapleFlightSeat as make}from'../src/render/maple-lane/maple-flight-seat.ts';
const tick=()=>new Promise(r=>setImmediate(r));
const owner=()=>{
 let dropped=0,painted=0;
 const q={ready:()=>dropped===0,paint:body=>{painted++;body();return 'loaned';},drop:()=>{dropped++;},forFlight:()=>true};
 return {q,n:()=>[dropped,painted]};
};
test('early real Begin seals stock and drops a subsequent completion',async()=>{
 const e={},f={},seat=make(),view=owner();let end,bs=0;
 seat.reset(e);seat.warm(e,()=>true,()=>new Promise(r=>end=r));await tick();
 assert.equal(seat.begin(e,f,()=>true),false);end(view.q);await tick();
 assert.equal(seat.paint(e,f,()=>true,()=>bs++),'stock'); assert.equal(bs,1);assert.deepEqual(view.n(),[1,0]);
});
test('primed original branch never mutates peers and does one paint, lost geofence irreversibly restores stock',async()=>{
 const e={},f={},seat=make(),v=owner();let n=0;
 seat.reset(e);seat.warm(e,()=>true,async()=>v.q);await tick();assert.equal(seat.state(),'prepared');
 assert.equal(seat.begin(e,f,()=>true),true);assert.equal(seat.paint(e,f,()=>true,()=>n++),'loaned');
 assert.equal(seat.paint(e,f,()=>false,()=>n++),'stock');
 assert.equal(seat.paint(e,f,()=>true,()=>n++),'stock');assert.deepEqual(v.n(),[1,1]);assert.equal(n,3);
});
test('a true painter exception never replays the world',async()=>{
 const e={},f={},seat=make(),v=owner(),error=new Error('host');let n=0;
 v.q.paint=body=>{body();throw error;};seat.reset(e);seat.warm(e,()=>true,async()=>v.q);await tick();
 seat.begin(e,f,()=>true);assert.throws(()=>seat.paint(e,f,()=>true,()=>n++),e=>e===error);assert.equal(n,1);
});
