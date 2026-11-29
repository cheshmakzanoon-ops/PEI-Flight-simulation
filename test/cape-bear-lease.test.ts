import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CapeSceneLease,capeClearToSwitch} from '../tools/qa/cape-bear-compound/scene-lease.ts';
const identity={id:'signed-cape-backfill',geometryFrame:'example-real-owner-snapshot',receiver:'compound'};
const roles=['ground','woodland','shade','tower','contact'];
function fx(throwsAt=-1,undoThrowsAt=-1){
 const a=roles.map(()=>false),events=[];
 const ports=roles.map((role,i)=>({role,pin:{...identity,receiver:role},
  preparedOnStock:()=>true,ownPreview:()=>a[i],inStock:()=>!a[i],
  install:()=>{events.push(['apply',role]);a[i]=true;if(i===throwsAt)throw Error('controlled partial error');},
  restoreStock:()=>{events.push(['undo',role]);if(i===undoThrowsAt)throw Error('simulated cleanup problem');a[i]=false;}
 }));
 return {a,events,ports,lease:new CapeSceneLease(identity)};
}
test('guard forbids an under-founded contact switch and invalid numbers',()=>{
 const area=[0,0,217,210],f={x:100,y:10,z:100,speed:0,airborne:false};
 assert.equal(capeClearToSwitch(f,area,6.7,9.94,true),false);
 assert.equal(capeClearToSwitch({...f,airborne:true,y:34},area,6.7,9.94),true);
 assert.equal(capeClearToSwitch({...f,x:230,speed:52},area,6.7,9.94,true),false);
 assert.equal(capeClearToSwitch({...f,x:480,speed:52},area,6.7,9.94,true),true);
 assert.equal(capeClearToSwitch({...f,x:480,speed:52},area,6.7,9.94,false),false);
 assert.equal(capeClearToSwitch({...f,y:Infinity},area,6.7,9.94,true),false);
});
test('never activates partial or unrelated incoming preparations',()=>{
 const {a,lease,ports,events}=fx();
 assert.equal(lease.prepare(ports),true);
 assert.equal(lease.prepare(ports.slice(0,4)),false);
 assert.equal(lease.start(true),false);
 assert.equal(lease.prepare(ports.map((p,i)=>i===4?{...p,pin:{...p.pin,geometryFrame:'stale'}}:p)),false);
 assert.equal(lease.start(true),false);
 assert.deepEqual(a,[false,false,false,false,false]);assert.deepEqual(events,[]);
});
test('refusal preserves every earlier receiver when any installation writes then fails',()=>{
 for(let failure=0;failure<roles.length;failure++){
  const {a,events,ports,lease}=fx(failure);
  assert.equal(lease.prepare(ports),true);assert.equal(lease.start(true),false);
  assert.equal(lease.state,'stock');assert.deepEqual(a,[false,false,false,false,false]);
  const intent=roles.slice(0,failure+1);
  assert.deepEqual(events.map(x=>x[1]),[...intent,...[...intent].reverse()]);
 }
});
test('failed cleanup is explicit and may not be presented as stock',()=>{
 const {lease,ports}=fx(4,2);
 assert.ok(lease.prepare(ports));assert.equal(lease.start(true),false);assert.equal(lease.state,'failed');
 assert.equal(lease.prepare(ports),false);
});
test('guarded accepted view keeps contact last, restores it first',()=>{
 const {a,events,ports,lease}=fx();
 assert.ok(lease.prepare(ports));assert.equal(lease.start(false),false);assert.equal(lease.start(true),true);
 assert.ok(a.every(Boolean));assert.equal(lease.restore(false),false);assert.equal(lease.restore(true),true);
 assert.equal(lease.state,'stock');assert.ok(a.every(x=>!x));
 assert.deepEqual(events.map(x=>x[1]),[...roles,...[...roles].reverse()]);
});

test('native Cape frame binds art and contact, then restores both on success and injected failure',()=>{
 const record=JSON.parse(readFileSync(new URL('../tools/qa/cape-bear-compound/recorded-atomic.json',import.meta.url),'utf8'));
 assert.deepEqual(record.errors,[]);assert.deepEqual(record.outsideRequests,[]);
 assert.equal(record.captures.length,1);
 const f=record.captures[0],p=f.atomic;
 assert.ok(f.pinExact&&f.score.exactRestore&&f.score.alphaIdentical);
 assert.equal(f.glError,0);assert.equal(f.pins.length,25);
 assert.equal(p.faultReached,1);assert.equal(p.scopedShadeDraws,1);assert.deepEqual(p.ports,roles);
 assert.ok(p.stablePilot&&p.faultImageRestored&&p.secondImageRestored&&p.equalsPriorVisualModel&&p.sameSubmissionsAsPriorVisualModel);
 assert.ok(p.applied-p.old>3.2);assert.equal(p.stockAgain,p.old);
});

test('ordinary Cape preview advances multiple live frames before exact requested unload',()=>{
 const record=JSON.parse(readFileSync(new URL('../tools/qa/cape-bear-compound/recorded-lifecycle.json',import.meta.url),'utf8'));
 assert.deepEqual(record.errors,[]);assert.deepEqual(record.outsideRequests,[]);
 const f=record.captures[0],v=f.lifetime;
 assert.ok(f.pinExact&&f.score.exactRestore&&f.score.alphaIdentical);
 assert.equal(v.reason,'test requested unload');assert.equal(v.rows.length,23);
 assert.ok(v.naturalProgress&&v.stillStock&&v.repeatedStockPixelsExact);
 assert.ok(v.actualTravelM>20.6);
 assert.ok(v.rows.at(-1).t-v.rows[0].t>.39);
 assert.equal(v.restoreContact,f.atomic.old);
 assert.ok(v.rows.every((row,i)=>row.phase==='preview'&&row.shadeSubmissions===1&&row.contact===f.atomic.applied&&
  (i===0||row.t>v.rows[i-1].t)));
});

test('Cape native ownership retirement returns to the verified old frame and contact',()=>{
 const record=JSON.parse(readFileSync(new URL('../tools/qa/cape-bear-compound/recorded-natural-retirement.json',import.meta.url),'utf8'));
 assert.deepEqual(record.errors,[]);assert.deepEqual(record.outsideRequests,[]);
 assert.equal(record.captures.length,1);
 const f=record.captures[0],p=f.lifetime;
 assert.ok(f.pinExact&&f.score.exactRestore&&f.score.alphaIdentical);
 assert.equal(f.glError,0);assert.equal(f.pins.length,25);
 assert.equal(p.reason,'native owner generation changed');assert.equal(p.rows.length,34);
 assert.ok(p.actualTravelM>77&&p.restoreRealTime>p.rows.at(-1).t&&p.stillStock&&p.repeatedStockPixelsExact&&p.naturalProgress);
 assert.equal(p.restoreContact,f.atomic.old);
 assert.ok(p.rows.every((k,i)=>k.phase==='preview'&&k.shadeSubmissions===1&&k.contact===f.atomic.applied&&
  (i===0||k.t>p.rows[i-1].t)));
});
