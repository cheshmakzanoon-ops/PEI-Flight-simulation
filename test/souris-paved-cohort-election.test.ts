import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compoundElection} from '../src/render/souris-paved-cohort/compound-election.ts';
function finish(){
 let dead=0,ready=true;
 return {arm:()=>ready,current:()=>ready,dispose(){dead++;},get releases(){return dead;},withdraw(){ready=false;}};
}
test('missing or late optional material never displaces the original',()=>{
 const q=compoundElection<ReturnType<typeof finish>>(),s=finish();
 assert(!q.latch(()=>true));
 assert(!q.accept(s,()=>true));
 assert.equal(q.current(),undefined);assert.equal(s.releases,1);
});
test('only a ready signed material can be elected at Begin and never earlier',()=>{
 const q=compoundElection<ReturnType<typeof finish>>(),s=finish();
 assert(q.accept(s,()=>true));assert.equal(q.current(),undefined);
 assert(q.latch(()=>true));assert.equal(q.current(),s);
 q.close();q.close();assert.equal(s.releases,1);
});
test('withdrawal fails closed and later candidates cannot rearm mid-flight',()=>{
 const q=compoundElection<ReturnType<typeof finish>>(),s=finish(),bad=finish();
 assert(q.accept(s,()=>true));assert(q.latch(()=>true));s.withdraw();
 assert.equal(q.current(),undefined);assert.equal(s.releases,1);
 assert(!q.accept(bad,()=>true));assert.equal(bad.releases,1);
});
test('failed validation or route exit releases only the optional material',()=>{
 const q=compoundElection<ReturnType<typeof finish>>(),s=finish(),next=finish();
 assert(!q.accept(s,()=>{throw Error('rejected optional sample');}));assert.equal(s.releases,1);
 assert(q.accept(next,()=>true));assert(!q.latch(()=>false));assert.equal(next.releases,1);
});
