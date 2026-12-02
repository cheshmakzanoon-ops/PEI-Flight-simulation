import assert from 'node:assert/strict';
import {test}from'node:test';
import {makeRusticoTimberSession as createQ}from'../src/render/rustico-timber-finish/session.ts';
import {makeHarbourviewSession as createR}from'../src/render/harbourview-wear/harbourview-session.ts';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fakeQ(q,host,{wait=false}={}){
 let ready=false,disposed=0,real=0,permit,resolve;
 const settled=new Promise(r=>resolve=r);
 let offer=0;
 q.dispatch(host,()=>true,(abort,admit)=>{
  permit=admit;
  return {settled,ready:()=>!abort.aborted&&ready&&admit('dispatch'),begin(t){
   if(!t||!admit('begin'))return false;++real;return true;
  },withExactCoownedRow(run){if(!admit('flight'))return;offer++;return run({role:'Q'});},dispose(){disposed++;}};
 });
 if(!wait)complete();
 function complete(){ready=true;resolve(true);}
 return {complete,counts:()=>[disposed,real,offer],permit};
}
test('art ready only at old Dispatch; old roof must independently mount, then bind single actual F',async()=>{
 const q=createQ(),e={},flight={},m=fakeQ(q,e);await tick();
 assert.equal(q.readiness(),'ready');assert.equal(m.permit('dispatch'),true);assert.equal(m.permit('flight'),false);
 assert(q.seal(e,true));assert.equal(q.readiness(),'begin');assert(!m.permit('dispatch'));
 q.afterOriginalBegin(e,flight,()=>true,()=>true);
 assert.equal(m.permit('flight'),true);
 assert.deepEqual(q.withOffer(e,flight,x=>x),{role:'Q'});
 q.retire();assert.deepEqual(m.counts(),[1,1,1]);
});
test('early or invalid actual Begin consumes old epoch and asynchronous completion is never a late mount',async()=>{
 const q=createQ(),e={},m=fakeQ(q,e,{wait:true});assert.equal(q.readiness(),'warm');
 assert(!q.seal(e,true));m.complete();await tick();assert.equal(q.readiness(),'stock');
 let d=0;q.dispatch(e,()=>true,()=>{d++;throw Error('should not stage again');});
 assert.equal(d,0);assert.deepEqual(m.counts(),[1,0,0]);
 q.afterOriginalBegin(e,{},()=>true,()=>true);assert.equal(q.readiness(),'stock');
 const x={},v=fakeQ(q,x);await tick();assert(!q.seal(x,false));assert.deepEqual(v.counts(),[1,0,0]);
});
test('R private offer is a one-synchronous-paint capability, never reusable as a cached row ticket',async()=>{
 const r=createR(),e={},f={};let dispose=0,offer;
 r.warm(e,()=>true,async()=>({live:()=>true,reserve:()=>true,paint(){throw Error('never old direct in this dry path');},
  exactCoownedRow:(check)=>({role:'R',readOnlyProof:check}),dispose(){dispose++;}}));
 await tick();r.seal(e,true);r.begin(e,f);
 assert.equal(r.withExactCoownedRow(e,{},()=>1),undefined);
 const v=r.withExactCoownedRow(e,f,()=>true,y=>{offer=y;assert(y.readOnlyProof());return 7;});
 assert.equal(v,7);assert(!offer.readOnlyProof());
 r.retire();assert.equal(dispose,1);
});

test('one genuine flight refusal consumes the façade without replay or later reentry',async()=>{
 const q=createQ(),e={},f={},m=fakeQ(q,e);let fit=true;
 await tick();assert(q.seal(e,true));q.afterOriginalBegin(e,f,()=>true,()=>fit);
 assert.equal(q.withOffer(e,f,()=>undefined),undefined);assert.equal(q.readiness(),'stock');
 assert.equal(q.withOffer(e,f,()=>7),undefined);assert.deepEqual(m.counts(),[1,1,1]);
});
