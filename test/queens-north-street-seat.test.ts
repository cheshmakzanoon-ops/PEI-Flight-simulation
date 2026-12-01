import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ResidentialStreetSeat} from '../src/render/queens-north-street/street-seat.ts';
const turn=()=>new Promise(r=>setImmediate(r));
const building=()=>({target:{},live:()=>true});
const lease=(fate='authored')=>{
 let n=0,p=0;
 return {ready:()=>n===0,paint(body){p++;body();return fate;},dispose(){n++;},get n(){return n;},get p(){return p;}};
};
test('initial actual scene stays stock, replacement never draws a second world and lease goes away on loss',async()=>{
 let count=0,v=building(),enabled=true;
 const a=lease(),l=new ResidentialStreetSeat(()=>v,()=>enabled,async()=>a);
 const body=()=>count++;
 assert.equal(l.paint(body),'stock');assert.equal(count,1);await turn();
 assert.equal(l.paint(body),'authored');assert.equal(count,2);assert.equal(a.p,1);
 enabled=false;
 assert.equal(l.paint(body),'stock');assert.equal(count,3);assert.equal(a.n,1);
});
test('an orphaned once-only candidate cannot replace a newly resident house tile',async()=>{
 let v=building(),first,closed=0;
 const a=lease(),b=lease(),l=new ResidentialStreetSeat(()=>v,()=>true,async(_,signal)=>{
  signal.addEventListener('abort',()=>closed++);
  return first?b:new Promise(r=>{first=r;});
 });
 l.paint(()=>{});await turn();
 v=building();l.paint(()=>{});await turn();
 assert.equal(closed,1);
 first(a);await turn();
 assert.equal(a.n,1);assert.equal(l.paint(()=>{}),'authored');
 assert.equal(b.p,1);l.reset();assert.equal(b.n,1);assert.equal(closed,2);
});

test('an already ready lease survives genuine Begin but eviction cannot prepare a replacement in flight',async()=>{
 let owner=building(),dispatch=true,count=0;
 const a=lease(),b=lease(),body=()=>{};
 const seat=new ResidentialStreetSeat(()=>owner,()=>true,async()=>{count++;return count===1?a:b;},()=>dispatch);
 seat.paint(body);await turn();assert(seat.readyForBegin());dispatch=false;
 assert.equal(seat.paint(body),'authored'); // retained preparation permit still works
 owner=building();assert.equal(seat.paint(body),'stock');await turn();
 assert.equal(a.n,1);assert.equal(count,1);assert.equal(seat.paint(body),'stock');
 dispatch=true;seat.reset();seat.paint(body);await turn();
 assert.equal(count,2);assert.equal(seat.paint(body),'authored');seat.reset();
});
