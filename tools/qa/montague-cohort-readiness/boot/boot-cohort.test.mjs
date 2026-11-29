import assert from 'node:assert/strict';
import test from 'node:test';
import {chooseDetachedMontagueBoot as choose} from './boot-cohort.ts';
const base=Object.freeze({scene:'stock',cover:'stock'}),packed=Object.freeze({scene:'complete preview',cover:'measured'});
const active={bundle:packed,foundationWire:'1fc0731870b4695526d6f82d4ee98da83c7e49f73bfb477f6fc11174a8bdacea',
 roadWire:'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1',
 originalOwner:'8,7',terrainSurvey:'montague-bridgehead-dry-preview',waterSurvey:'montague-bridge-channel-preview',
 bridgeParts:['surveyed deck and approaches','paired raised concrete walks','curved steel span profiles','open galvanized railing',
 'single visible pier: approximate form','land-qualified approach skirts','paired yellow deck lines','curb-edge markings']
 .map((name,i)=>({name,vertices:[15210,7500,8922,16488,72,1038,1416,1044][i]}))};
test('ordinary case never starts optional construction or waits for it',async()=>{let n=0;const r=await choose(base,false,async()=>{n++;throw Error()});assert.equal(n,0);assert.equal(r.bundle,base);});
test('all signed peers travel together, never returns a partly constructed optional bundle',async()=>{
 const ok=await choose(base,true,async()=>active);assert.equal(ok.kind,'measured');assert.equal(ok.bundle,packed);
 for(const bad of [{originalOwner:'8,8'},{terrainSurvey:''},{waterSurvey:''},{roadWire:'x'},{foundationWire:'x'},{bundle:base},{bridgeParts:undefined},{bridgeParts:active.bridgeParts.slice(0,7)}]){
  const r=await choose(base,true,async()=>({...active,...bad}));assert.equal(r.kind,'stock');assert.equal(r.bundle,base);
 }
});
test('exception after optional datasets have loaded keeps the original whole bundle',async()=>{
 const r=await choose(base,true,async()=>{const unused=active.bundle;assert.equal(unused.cover,'measured');throw Error('road construction');});
 assert.equal(r.bundle,base);assert.equal(r.reason,'failed');
});
test('a late success cannot replace the selected original after deadline',async()=>{
 let finish;let stopped=false;
 const selection=choose(base,true,(s)=>{s.addEventListener('abort',()=>{stopped=true});return new Promise(r=>{finish=r;});},undefined,10);
 const r=await selection;assert.equal(r.bundle,base);assert.equal(r.reason,'expired');assert(stopped);
 finish(active);await new Promise(setImmediate);assert.equal(r.bundle,base);
});
test('cancelled startup does not publish a late measured bundle',async()=>{
 const ctrl=new AbortController();let inner;
 const r=choose(base,true,(s)=>{inner=s;return new Promise(()=>{});},ctrl.signal);await Promise.resolve();ctrl.abort();
 const selected=await r;assert.equal(selected.bundle,base);assert.equal(selected.reason,'cancelled');assert(inner.aborted);
});
