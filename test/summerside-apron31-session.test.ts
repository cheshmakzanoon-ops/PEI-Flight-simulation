import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ApronSeat,APRON_ATTEMPTS,APRON_READY_MS} from '../src/render/summerside-apron31/apron-seat.ts';
import {apron31Strength} from '../src/render/summerside-apron31/strength.ts';
const settle=()=>new Promise(r=>setImmediate(r));
function fixture(kind='success'){
 let attempts=0,disposals=0,original=0,art=0,gains=[],healthy=true,goodSource=true,sourceCalls=0;
 let originalOwner={},currentOwner=originalOwner;let s;const f={};
 const frame={phase:'dispatch',flight:null,time:0,permitted:true,scopeStrength:1};
 const signals=[];const prepare=async (ref, signal, permit)=>{
  attempts++;signals.push(signal);
  const epoch={alive:true,versionHealthy:healthy};
  const a={live:()=>epoch.alive&&healthy&&!signal.aborted&&permit(),dispose:()=>{epoch.alive=false;disposals++;},
   paint(body,g){
    assert(g>0&&g<=1);body();
    if(s==='owner-culled'||s==='original')return s;
    art++;gains.push(g);return 'one-sorted-slot';
   }};
  if(kind==='failed')throw Error('optional compiled module unavailable');
  return a;
 };
 const seat=new ApronSeat(prepare,()=>{
  sourceCalls++;const member=currentOwner;
  return {id:member,current:()=>goodSource&&member===currentOwner};
 },()=>frame);
 return {f,seat,frame,gains,signals,p(cb){seat.paint(cb??(()=>original++))},
  counts:()=>[attempts,disposals,original,art],sourceCalls:()=>sourceCalls,
  prepared(v){healthy=v},identity(v){if(v)currentOwner=originalOwner;else currentOwner={}},
  current(v){goodSource=v},sort(v){s=v}, fly(flight=f,time=11){Object.assign(frame,{phase:'flight',flight,time});}};
}
test('outside the allowed route no prepare or source read takes place',async()=>{
 const m=fixture();m.frame.permitted=false;
 for(let i=0;i<90;i++)m.p();
 assert.equal(m.sourceCalls(),0);await settle();assert.deepEqual(m.counts(),[0,0,90,0]);
});
test('cold unsupported Dispatch can become physically eligible; no art in Dispatch',async()=>{
 const m=fixture();
 m.frame.permitted=false;m.p();m.frame.permitted=true;m.p();await settle();assert.deepEqual(m.counts(),[1,0,2,0]);
 m.seat.begin(m.f,true);m.fly();m.p();assert.deepEqual(m.counts(),[1,0,3,1]);
 assert.deepEqual(m.gains,[1]);
});
test('untrusted Begin and restarted attempt both remain stock',async()=>{
 for(const trusted of [false,true]){
  const m=fixture();m.p();await settle();m.seat.begin(m.f,trusted);
  m.fly(trusted?{}:m.f);m.p();await settle();assert.deepEqual(m.counts(),[1,1,2,0]);
  assert.equal(m.sourceCalls(),1);
 }
});
test('1208 viewport refusal, reacquiring the old viewport, then genuine Dispatch reentry',async()=>{
 const m=fixture();m.p();await settle();m.seat.begin(m.f,true);m.fly();m.p();
 m.frame.permitted=false;m.p();m.frame.permitted=true;
 for(let i=0;i<48;i++)m.p();
 await settle();assert.deepEqual(m.counts(),[1,1,51,1]);
 // Fresh real Dispatch is not incorrectly forced to have old f.time=0.
 Object.assign(m.frame,{phase:'dispatch',flight:null,time:85});m.seat.reset(true);m.p();
 await settle();const next={};m.seat.begin(next,true);m.fly(next,0);m.p();
 assert.deepEqual(m.counts(),[2,1,53,2]);assert.deepEqual(m.gains,[1,1]);
});
test('explicit unsupported camera/mode and stale request never re-arm on Resume',async()=>{
 const m=fixture();m.p();await settle();m.seat.begin(m.f,true);m.fly();m.p();
 m.frame.phase='unsupported';m.p();m.fly();m.p();await settle();
 assert.deepEqual(m.counts(),[1,1,4,1]);
});
test('one same-owner restamp before any art re-qualifies but retains a bounded attempt count',async()=>{
 const m=fixture();m.p();await settle();m.seat.begin(m.f,true);m.fly();
 m.frame.scopeStrength=0;m.prepared(false);m.p();
 m.prepared(true);for(let i=0;i<26;i++)m.p();await settle();
 assert.deepEqual(m.counts(),[2,1,28,0]);
 m.frame.scopeStrength=1;m.frame.time=12;m.p();
 assert.deepEqual(m.counts(),[2,1,29,1]);
 m.prepared(false);m.p();m.prepared(true);for(let i=0;i<40;i++)m.p();
 await settle();assert.deepEqual(m.counts(),[2,2,70,1]);
});
test('true underlying mesh loss before art hard-retires instead of accepting a replacement',async()=>{
 const m=fixture();m.p();await settle();m.seat.begin(m.f,true);m.fly();
 m.frame.scopeStrength=0;m.identity(false);m.p();m.identity(true);
 for(let i=0;i<32;i++)m.p();await settle();
 assert.deepEqual(m.counts(),[1,1,34,0]);
});
test('actual K cull does not reset, but a failing present sort slot closes only the extra lease',async()=>{
 const m=fixture();m.p();await settle();m.seat.begin(m.f,true);m.fly();
 m.sort('owner-culled');m.p();m.sort(null);m.p();assert.deepEqual(m.counts(),[1,0,3,1]);
 m.sort('original');m.p();m.sort(null);for(let i=0;i<45;i++)m.p();
 await settle();assert.deepEqual(m.counts(),[1,1,49,1]);
});
test('failed optional readiness stops after two attempts without delaying Begin',async()=>{
 const m=fixture('failed');m.p();await settle();m.seat.begin(m.f,true);m.fly();
 for(let i=0;i<90;i++){m.p();await settle();}
 assert.deepEqual(m.counts(),[APRON_ATTEMPTS,0,91,0]);assert(m.signals.every(s=>s.aborted));
});
test('timeout aborts the job; a physically stale completion is disposed and never attaches',async(t)=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const f={},state={phase:'dispatch',flight:null,time:0,permitted:true,scopeStrength:1};
 let resolve, signal,disposed=0,old=0;
 const m=new ApronSeat(async(_,s)=>{signal=s;return await new Promise(r=>resolve=r);},()=>({id:{},current:()=>true}),()=>state);
 m.paint(()=>old++);await settle();assert.equal(signal.aborted,false);
 t.mock.timers.tick(APRON_READY_MS);assert.equal(signal.aborted,true);
 resolve({live:()=>true,dispose(){disposed++},paint(){throw Error('expired should not paint');}});await settle();
 m.begin(f,true);Object.assign(state,{phase:'flight',flight:f,time:13});m.paint(()=>old++);
 assert.equal(disposed,1);assert.equal(old,2);
});
test('late material uses local fade, preserves normal stock before discovery',async()=>{
 let resolve;const f={},owner={},state={phase:'dispatch',flight:null,time:0,permitted:true,scopeStrength:1};
 const gains=[];let original=0;
 const m=new ApronSeat(async()=>await new Promise(r=>resolve=r),()=>({id:owner,current:()=>true}),()=>state);
 m.paint(()=>original++);m.begin(f,true);Object.assign(state,{phase:'flight',flight:f,time:20});m.paint(()=>original++);
 await settle();resolve({live:()=>true,dispose(){},paint(b,g){b();gains.push(g);return 'one-sorted-slot';}});
 await settle();m.paint(()=>original++);state.time=20.45;m.paint(()=>original++);state.time=21;m.paint(()=>original++);
 assert.equal(original,5);assert.equal(gains.length,2);assert(Math.abs(gains[0]-.5)<1e-5);assert.equal(gains[1],1);
});
test('a foreign render failure is rethrown after one body invocation, no fallback repaint',async()=>{
 const m=fixture();m.p();await settle();m.seat.begin(m.f,true);m.fly();
 const e=Error('renderer'),entered=[];
 assert.throws(()=>m.p(()=>{entered.push(1);throw e;}),ex=>ex===e);assert.deepEqual(entered,[1]);
 m.p();assert.deepEqual(m.counts(),[1,1,2,0]);
});
test('full gain at inherited actual aperture eyes; quiet limits do not clock or steer the player',()=>{
 for(const x of [[-45295.58722116571,93.13396036816903,12115.630833006137],[-45318.67953153839,93.37924672234021,12092.36750746025]])
  assert.equal(apron31Strength(...x),1);
 assert.equal(apron31Strength(-45452+385,94,11992),0);
 assert.equal(apron31Strength(-45452,213,11992),0);
 assert(apron31Strength(-45452+335,95,11992)>0&&apron31Strength(-45452+335,95,11992)<1);
 assert.equal(apron31Strength(-45452,NaN,11992),0);
});
