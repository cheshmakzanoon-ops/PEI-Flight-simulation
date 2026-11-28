import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyze,footprintBound,fromReserved,necessary} from '../tools/qa/holman-ground-coowners.mjs';
const fixture=readFileSync(new URL('../tools/qa/data/holman-ground/reserved-controls.json',import.meta.url));
const stock=()=>fromReserved(fixture);
const sides=(r,k)=>r.filter(x=>x.side===k);
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
test('a shared receiver cell cannot move further than any single co-owner permits',()=>{
 const rows=[{owners:['roads','parking'],error:-.7},{owners:['roads'],error:-.6},{owners:[],error:.2}];
 const without=footprintBound(rows,{roads:.6},.2);
 const withSmall=footprintBound(rows,{roads:.6,parking:.1},.2);
 assert.equal(without.immutable,1);assert.equal(withSmall.immutable,0);
 close(without.bestAbsP90M,.56);close(withSmall.bestAbsP90M,.48);
 assert(!necessary(withSmall));
});
test('signed median reports the nearest endpoint, not median absolute error',()=>{
 const rows=[{owners:['roads'],error:-.9},{owners:[],error:-.2},{owners:['roads'],error:.8},{owners:[],error:.3}];
 const out=footprintBound(rows,{},.03);
 close(out.bestAbsP90M,.87);
 close(out.bestPossibleAbsSignedMedianM,.02);
 assert(!necessary(out));
 assert.equal(footprintBound(rows,{},Infinity).bestPossibleAbsSignedMedianM,0);
});
test('preserve all withheld bytes; only road and parking form the minimal movable set',()=>{
 assert.throws(()=>fromReserved(Buffer.concat([fixture,Buffer.from('\n')])),/Unexpected/);
 const x=analyze(stock());
 assert.equal(x.cases.length,16);
 assert.deepEqual(x.minimal.map(q=>q.enabled),[['roads','parking']]);
 close(x.minimal[0].oneBoundForAllMovableM.west,.1514040073);
 close(x.minimal[0].unlimitedUnprotectedMovementM.south,.2884924759);
 const old=x.cases.find(q=>q.enabled.length===0);
 close(old.sides.west.bestAbsP90M,.46500054446377026);
});
test('south parking is required even with unlimited unprotected cells; 30cm is only optimistic',()=>{
 const south=sides(stock(),'south');
 assert(!necessary(footprintBound(south,{roads:Infinity},Infinity)));
 assert(!necessary(footprintBound(south,{roads:Infinity,parking:.288},Infinity)));
 assert(necessary(footprintBound(south,{roads:Infinity,parking:.289},Infinity)));
 const r=analyze(stock());
 assert(r.example300mm.passesNecessaryCondition);
 assert.match(r.mountDecision,/^HOLD/);
 assert.deepEqual(r,JSON.parse(readFileSync(new URL('../docs/art/holman-centre-coupled-bound.json',import.meta.url))));
});
