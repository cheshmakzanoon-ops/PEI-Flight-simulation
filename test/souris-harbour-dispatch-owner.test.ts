import {test} from 'node:test';
import assert from 'node:assert/strict';
import {StableDispatchOwner,holdsDispatchAttempt} from '../src/render/souris-harbour/dispatch-owner.ts';
test('Souris optional data requires three distinct completed original paints of the same owner',()=>{
 const history=new StableDispatchOwner(),mesh={},geometry={},material={};
 assert.equal(history.see(mesh,geometry,material,1),false);
 assert.equal(history.see(mesh,geometry,material,1),false);
 assert.equal(history.see(mesh,geometry,material,2),false);
 assert.equal(history.see(mesh,geometry,material,3),true);
});
test('replacing any streamed identity or resetting the route discards its prior readiness',()=>{
 const w=new StableDispatchOwner(),m={},g={},q={},alternate={};
 assert.equal(w.see(m,g,q,10),false);assert.equal(w.see(m,g,q,11),false);
 assert.equal(w.see(m,alternate,q,12),false);assert.equal(w.see(m,alternate,q,13),false);
 assert.equal(w.see(m,alternate,q,14),true);
 assert.equal(w.see(m,alternate,{},15),false);
 assert.equal(w.see(m,alternate,q,NaN),false);
 w.clear();assert.equal(w.see(m,g,q,17),false);
});
test('a transient scope loss does not spend the next valid optional attempt; real errors hold',()=>{
 assert.equal(holdsDispatchAttempt(false,false),false);
 assert.equal(holdsDispatchAttempt(false,true),false);
 assert.equal(holdsDispatchAttempt(true,false),false);
 assert.equal(holdsDispatchAttempt(true,true),true);
});
