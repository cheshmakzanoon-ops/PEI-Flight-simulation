import test from 'node:test';
import assert from 'node:assert/strict';
import {buildContactRamp} from './anchored-contact-ramp.ts';

const p=(x,z=0)=>({x,z});
const row=(a,b,width=4.8)=>({start:a,end:b,expectedMaximumWidth:width});
const straight=()=>Array.from({length:8},(_,i)=>row(p(i*25),p((i+1)*25)));

test('dual exact stock joins, cubic shoulder, one flat contact core',()=>{
 const ramp=buildContactRamp(straight(),24);
 assert(ramp);
 assert.equal(ramp.length,200);
 for(const x of [0,200]) {
  assert.equal(ramp.locate(p(x)).weight,0);
  assert.equal(ramp.locate(p(x)).physicalFull,false);
 }
 assert.equal(ramp.locate(p(12)).weight,.5);
 assert.equal(ramp.locate(p(188)).weight,.5);
 assert.equal(ramp.locate(p(100)).weight,1);
 assert(ramp.locate(p(100)).physicalFull);
 assert(!ramp.locate(p(24)).physicalFull);
 assert.equal(ramp.locateOwned(0,p(.0001,4.8)).weight,0);
 assert.equal(ramp.locateOwned(7,p(199.9999,-4.8)).weight,0);
 assert.equal(ramp.locate(p(75,5)),undefined);
 assert.equal(ramp.locateOwned(7,p(125)),undefined);
 assert.equal(ramp.locateOwned(NaN,p(125)),undefined);
 assert.equal(ramp.locate(p(NaN)),undefined);
});
test('refuses nonfinite widths, gaps or invalid lengths; ambiguous overlapping pavement needs an owned primitive',()=>{
 for (const bad of [NaN, Infinity, -1, 7.1]) {
  const spans=straight();spans[3]={...spans[3],expectedMaximumWidth:bad};
  assert.equal(buildContactRamp(spans,24),undefined);
 }
 const disconnected=straight();
 disconnected[2]=row(p(50,.005),p(75));
 assert.equal(buildContactRamp(disconnected,24),undefined);
 assert.equal(buildContactRamp(straight(),41),undefined);
 assert.equal(buildContactRamp(straight().slice(0,2),24),undefined);
 const points=[p(-75),p(-50),p(-25),p(0),p(25),p(25,3),p(0,3),p(-25,3),p(-50,3)];
 const ramp=buildContactRamp(points.slice(0,-1).map((v,i)=>row(v,points[i+1])),24);
 assert(ramp);
 const conflict=p(-10,1);
 assert.equal(ramp.locate(conflict),undefined);
 assert.equal(ramp.locateOwned(2,conflict).distance,65);
 assert.equal(ramp.locateOwned(6,conflict).distance,138);
});
