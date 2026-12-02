import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeGroundFinishSession,type GroundSample} from '../src/render/maple-lane/ground-light/ground-flight-session.ts';
import {StandardMeadow} from '../src/render/meadow-standard.ts';
import {CANOPY_FENCE} from '../src/render/canopy-fence.generated.ts';
const tick=()=>new Promise<void>(setImmediate);
const yes=()=>true;
const stamp=(sim:number,wall=1000+sim*1000)=>({sim,wall});
async function fixture(ready=true){
 const session=makeGroundFinishSession<object,string>(),epoch={},flight={};
 let sample:GroundSample|undefined,closed=0,asked=0,dispatch=true,accept=true;
 session.reset(epoch);
 session.warm(epoch,yes,async()=>({ready:()=>ready&&dispatch,seal:()=>dispatch,offer:()=>{asked++;return accept?'one ground draw':undefined;},
  sample:()=>sample,close:()=>{closed++;}}));
 await tick();
 return {s:session,f:flight,e:epoch,go:(allowed=true)=>{const v=session.start(epoch,flight,allowed,stamp(0));dispatch=false;return v;},
  set:(z:GroundSample|undefined)=>{sample=z;},bad:()=>{accept=false;},near:(x:number,wall?:number)=>session.offer(epoch,flight,yes,stamp(x,wall)),
  stats:()=>[asked,closed]};
}
test('canonical meadow signing and fade never borrow G before settled, then one original G loan is eligible',async()=>{
 const h=await fixture();
 let release:(s:string)=>void=()=>{};
 const meadow=new StandardMeadow({} as never,()=>new Promise<string>(r=>{release=r;}));
 assert.equal(meadow.update(0,false,yes),0);
 assert(h.go());
 for(const t of [.01,.15]){meadow.update(t,true,yes);h.set(meadow.state);assert.equal(h.near(t),undefined);}
 assert.deepEqual(h.stats(),[0,0]);
 await tick();release(CANOPY_FENCE.pins.coverDecoded);await tick();
 for(const t of [.21,.41]){assert(meadow.update(t,true,yes)<1);h.set(meadow.state);assert.equal(h.near(t),undefined);}
 assert.equal(meadow.update(.60,true,yes),1);h.set(meadow.state);
 assert.equal(h.near(.60),'one ground draw');
 assert.deepEqual(h.stats(),[1,0]);
 meadow.update(.8,false,yes);h.set(meadow.state);assert.equal(h.near(.8),undefined);
 meadow.update(1.2,true,yes);meadow.update(1.9,true,yes);h.set(meadow.state);assert.equal(h.near(1.9),undefined);
 assert.deepEqual(h.stats(),[1,1]);
});
test('unprepared/denied starts cannot awaken later; scope and transition only admit monotonic finite canonical values',async()=>{
 const miss=await fixture(false);assert(!miss.go());assert.deepEqual(miss.stats(),[0,1]);
 const deny=await fixture();assert(!deny.go(false));assert.deepEqual(deny.stats(),[0,1]);
 const regress=await fixture();assert(regress.go());regress.set({proof:'ready',strength:.5});assert(!regress.near(.3));
 regress.set({proof:'ready',strength:.4});assert(!regress.near(.4));regress.set({proof:'ready',strength:1});assert(!regress.near(.5));
 assert.deepEqual(regress.stats(),[0,1]);
 const stale=await fixture();assert(stale.go());stale.set({proof:'ready',strength:1});assert(!stale.near(2.01));
 const wall=await fixture();assert(wall.go());wall.set({proof:'ready',strength:1});assert(!wall.near(.03,13001));
 const nan=await fixture();assert(nan.go());nan.set({proof:'ready',strength:NaN});assert(!nan.near(.2));
 const stock=await fixture();assert(stock.go());stock.set({proof:'stock',strength:0});assert(!stock.near(.2));
 const staleProof=await fixture();assert(staleProof.go());staleProof.set({proof:'checking',strength:0});assert(!staleProof.near(.2));
 staleProof.set({proof:'cold',strength:0});assert(!staleProof.near(.3));assert.deepEqual(staleProof.stats(),[0,1]);
 for(const x of [stale,wall,nan,stock])assert.deepEqual(x.stats(),[0,1]);
});
test('a lost dependency or declined material after Begin cannot reacquire an active lease',async()=>{
 const h=await fixture();assert(h.go());h.set({proof:'ready',strength:1});h.bad();assert(!h.near(.7));assert.deepEqual(h.stats(),[1,1]);assert(!h.near(.8));
 const g=await fixture();assert(g.go());g.set({proof:'checking',strength:0});assert(!g.s.offer(g.e,g.f,()=>false,stamp(.15)));
 g.set({proof:'ready',strength:1});assert(!g.near(.8));assert.deepEqual(g.stats(),[0,1]);
});
