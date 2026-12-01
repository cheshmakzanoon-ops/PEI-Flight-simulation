import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {OlearyTwoExteriorSeat} from '../src/render/oleary-inboard/lifecycle.ts';
const text=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const uncommitted=()=>assert(text.indexOf('const exteriorAtBegin=olearyExterior?.begin')<text.indexOf('olDrySeat?.begin(olDryGate'));
const committed=()=>assert(text.indexOf('ui.departure(i);\n  exteriorAtBegin?.(f);')>=0);
function data(){
 const seat=new OlearyTwoExteriorSeat<object>(()=>true),flight={};
 let mode='dispatch',road='ready',count=0,painted=0,disposed=0;
 const update=async(present:boolean)=>{
  seat.warm({current:()=>mode==='dispatch'&&road==='ready',prepare:async()=>{
   count++;
   return present?{alive:()=>mode==='dispatch'?road==='ready':mode==='flight'&&road==='active',
    draw:(_f,paint)=>{painted++;paint();return true;},dispose:()=>disposed++}:undefined;
  }},true);
  await new Promise<void>(r=>setImmediate(r));
 };
 const begin=(trusted=true)=>{
  const next=seat.begin(trusted,mode==='dispatch'&&road==='ready',()=>road==='active');
  road='active';mode='flight';
  return next?.(flight);
 };
 const redispatch=()=>{
  assert(text.includes("if(after==='dispatch'&&before!=='dispatch')olearyExterior?.reset();"));
  mode='dispatch';road='ready';seat.reset();
 };
 return {seat,flight,update,begin,redispatch,counts:()=>({count,painted,disposed})};
}
test('art takes the still-original Dispatch witness, then activates only after the existing real Flight transition',async()=>{
 uncommitted();committed();
 const q=data();await q.update(true);
 assert(q.begin());assert(q.seat.active);
 let world=0;q.seat.paint(q.flight,true,()=>world++);
 assert.equal(world,1);assert.equal(q.counts().painted,1);
});
test('an early or optional missing art stays stock and a genuine same-site return can request it again',async()=>{
 const q=data();await q.update(false);
 assert.equal(q.begin(),undefined);assert(!q.seat.active);
 let world=0;q.seat.paint(q.flight,true,()=>world++);
 assert.equal(world,1);assert.equal(q.counts().painted,0);
 q.redispatch();await q.update(true);assert(q.begin());
 q.seat.paint(q.flight,true,()=>world++);
 assert.deepEqual(q.counts(),{count:2,painted:1,disposed:0});
});
test('wrong flight identity restores the old world in one normal draw and retires the offer',async()=>{
 const q=data();await q.update(true);assert(q.begin());
 let world=0;q.seat.paint({},true,()=>world++);
 assert.equal(world,1);assert(!q.seat.active);
 assert.deepEqual(q.counts(),{count:1,painted:0,disposed:1});
});
