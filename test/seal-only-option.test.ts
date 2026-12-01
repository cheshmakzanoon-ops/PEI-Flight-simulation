import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSealOnlyOption } from '../src/render/souris-west-art/seal-only-option.ts';

const candidate=(usable=true)=>{
 let live=usable,count=0;
 return {eligible:()=>live,release:()=>{count++;},fail:()=>{live=false;},count:()=>count};
};

test('baseline starts immediately when the cover wire never resolves or fails',async()=>{
 const seat=makeSealOnlyOption();
 let deliver;
 const optionalWire=new Promise<ReturnType<typeof candidate>>(r=>{deliver=r;}).then(seat.offer);
 assert.equal(seat.current(),undefined);
 assert.equal(seat.seal(),true);
 assert.equal(seat.status(),'baseline');
 const late=candidate(); deliver(late);
 assert.equal(await optionalWire,false);
 assert.equal(late.count(),1);
 assert.equal(seat.current(),undefined);
 assert.equal(seat.seal(),false);
});

test('verified optional cover elected only at seal and never reopened after degradation',()=>{
 const seat=makeSealOnlyOption<ReturnType<typeof candidate>>(), a=candidate(),b=candidate();
 assert.equal(seat.offer(a),true);
 assert.equal(seat.current(),undefined);
 assert.equal(seat.seal(),true);
 assert.equal(seat.current(),a);
 a.fail();
 assert.equal(seat.current(),undefined);
 assert.equal(seat.status(),'baseline');
 assert.equal(a.count(),1);
 assert.equal(seat.offer(b),false);
 assert.equal(b.count(),1);
 seat.close();seat.close();
 assert.equal(a.count(),1);assert.equal(b.count(),1);
});

test('unlinked offer is discarded; close is idempotent and rejects async settlement',()=>{
 const seat=makeSealOnlyOption(), unlinked=candidate(false), good=candidate(), late=candidate();
 assert.equal(seat.offer(unlinked),false);
 assert.equal(unlinked.count(),1);
 assert.equal(seat.offer(good),true);
 seat.close();seat.close();
 assert.equal(good.count(),1);
 assert.equal(seat.offer(late),false);
 assert.equal(late.count(),1);
 assert.equal(seat.seal(),false);
});

test('loss between ready and trusted Start elects protected baseline without touching it',()=>{
 const seat=makeSealOnlyOption(), cover=candidate();
 seat.offer(cover);
 cover.fail();seat.seal();
 assert.equal(seat.status(),'baseline');
 assert.equal(seat.current(),undefined);
 assert.equal(cover.count(),1);
});

test('reoffering same live candidate does not dispose its owned material twice',()=>{
 const seat=makeSealOnlyOption(), cover=candidate();
 assert.equal(seat.offer(cover),true);
 assert.equal(seat.offer(cover),true);
 seat.seal();
 assert.equal(seat.offer(cover),false);
 assert.equal(cover.count(),0);
 assert.equal(seat.current(),cover);
 seat.close();
 assert.equal(cover.count(),1);
});
