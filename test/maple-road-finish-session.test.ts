import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoadFinishSession} from '../src/render/maple-lane/road-finish/road-finish-session.ts';
const tick=()=>new Promise(done=>setImmediate(done));
const actors=()=>{
 const f={},epoch={},product={},session=makeRoadFinishSession<typeof f,typeof product>();let dropped=0,sealed=0;
 const model={ready:()=>dropped===0,seal:()=>++sealed===1,offer:()=>product,close:()=>{dropped++;}};
 session.reset(epoch);return {f,epoch,product,session,model,inspect:()=>[dropped,sealed]};
};
test('late optional module cannot alter the flight; discard exactly once',async()=>{
 const {f,epoch,session,model,inspect}=actors();let finish!;
 assert.equal(session.cold(epoch),true);
 assert.equal(session.warm(epoch,()=>true,()=>new Promise(r=>finish=r)),true);await tick();
 assert.equal(session.cold(epoch),false);assert.equal(session.start(epoch,f,true),false);
 finish(model);await tick();assert.deepEqual(inspect(),[1,0]);
 assert.equal(session.offer(epoch,f,()=>true),undefined);
});
test('synchronous trusted flight seals and borrows R only with prior Q acceptance',async()=>{
 const a=actors();a.session.warm(a.epoch,()=>true,async()=>a.model);await tick();
 assert.equal(a.session.start(a.epoch,a.f,false),false);
 assert.equal(a.session.offer(a.epoch,a.f,()=>true),undefined);assert.deepEqual(a.inspect(),[1,0]);
 const b=actors();b.session.warm(b.epoch,()=>true,async()=>b.model);await tick();
 assert.equal(b.session.start(b.epoch,b.f,true),true);
 assert.equal(b.session.offer(b.epoch,{},()=>true),undefined);
 assert.equal(b.session.offer(b.epoch,b.f,()=>true),b.product);
 assert.equal(b.session.offer(b.epoch,b.f,()=>false),undefined);
 assert.equal(b.session.offer(b.epoch,b.f,()=>true),undefined);
 assert.deepEqual(b.inspect(),[1,1]);
});
test('module failure, invalid flags, and stale epochs fail to original road',async()=>{
 const a=actors(),next={};
 a.session.warm(a.epoch,()=>true,async()=>{throw Error('offline');});await tick();
 a.session.reset(next);assert.equal(a.session.cold(next),true);
 a.session.warm(next,()=>true,async()=>a.model);await tick();
 assert.equal(a.session.start(a.epoch,a.f,true),false);
 assert.equal(a.session.start(next,a.f,true),true);
 a.session.reset({});
 assert.equal(a.session.offer(next,a.f,()=>true),undefined);assert.deepEqual(a.inspect(),[1,1]);
});
