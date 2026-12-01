import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {PINS as FRONT} from '../src/render/queens-harbour-walls/pins.generated.ts';
import {RETURN_PINS,SUFFIX} from '../src/render/queens-harbour-walls/return-pins.generated.ts';
import {joinedReturnPayload} from '../src/render/queens-harbour-walls/return.ts';
import {QueensWallSeat} from '../src/render/queens-harbour-walls/seat.ts';
const dir=new URL('../src/render/queens-harbour-walls/',import.meta.url);
const H=(a:Uint8Array)=>createHash('sha256').update(a).digest('hex');
test('optional return authenticates every old frontage bank before combining exact new corners',async()=>{
 const original=gunzipSync(await readFile(new URL('QUEENS-HARBOUR-FACE.rgpack',dir)));
 const tail=new Uint8Array(await readFile(new URL('QUEENS-RETURN-SUFFIX.rgpack',dir)));
 const prefix=(name:string)=>{
  const a=FRONT.attrs.find(x=>x.name===name);
  return a?Uint8Array.from(original.subarray(a.offset,a.offset+a.bytes)):undefined;
 };
 const ctl=new AbortController(),data=await joinedReturnPayload(prefix,tail,ctl.signal);
 assert.ok(data);
 assert.equal(H(data),RETURN_PINS.rawSHA);assert.equal(tail.byteLength,SUFFIX.transferBytes);
 assert.equal(data.byteLength,RETURN_PINS.rawBytes);assert.equal(RETURN_PINS.art,1419);assert.equal(RETURN_PINS.retained,79617);
 assert.deepEqual(RETURN_PINS.removed,[79092,79095,79098,79101,79122]);
 for(const [i,z]of RETURN_PINS.attrs.entries()){
  assert.equal(H(data.subarray(z.offset,z.offset+z.bytes)),z.sha);
  assert.equal(H(data.subarray(z.offset,z.offset+FRONT.attrs[i].bytes)),FRONT.attrs[i].sha);
 }
 const bad=(name:string)=>{const x=prefix(name);if(x&&name==='position')x[0]^=1;return x;};
 assert.equal(await joinedReturnPayload(bad,tail,ctl.signal),undefined);
 assert.equal(await joinedReturnPayload(prefix,tail.slice(0,-1),ctl.signal),undefined);
 ctl.abort();assert.equal(await joinedReturnPayload(prefix,tail,ctl.signal),undefined);
});

const tick=()=>new Promise<void>(r=>setImmediate(r));
function rig(supply:'present'|'absent'|'late'){
 const flight={},mesh={},g={};let f={mode:'dispatch',dispatch:true,flight,active:false,inRaster:true};
 const traces:string[]=[];let release=()=>{};
 const make=(name:string)=>{
  let inside=false,disposed=false;
  return {live:()=>!disposed,cooperate(_:unknown,__:unknown,emit:(k:unknown)=>void){
   if(!inside)return false;emit(name);return true;
  },draw(permit:()=>boolean,body:()=>void){
   if(!permit()){body();return false;}
   traces.push(name);inside=true;try{body();}finally{inside=false;}return true;
  },dispose(){disposed=true;traces.push(name+'-disposed');}};
 };
 const a=make('original-front'),b=make('paired-return');
 type Ctor=ConstructorParameters<typeof QueensWallSeat>[0];
 const paint=()=>seat.paint(()=>{traces.push('base');seat.cooperate(mesh as never,g as never,((x:string)=>traces.push(x+'-coowned')) as never);});
 const seat=new QueensWallSeat({renderer:{} as never,scene:{} as never,camera:{} as never,
  frame:()=>f,source:()=>({mesh:mesh as never,wire:new ArrayBuffer(0),current:()=>true}),
  prepare:(async()=>a) as Ctor['prepare'],
  upgrade:(async()=>{traces.push('upgrade-request');
   if(supply==='late')await new Promise<void>(r=>release=r);
   return supply==='absent'?undefined:b;
  }) as Ctor['upgrade']});
 return {paint,traces,finish:()=>release(),flight:()=>{f={...f,mode:'flight',active:true,dispatch:false};},
  dispatch:()=>{f={...f,mode:'dispatch',active:false,dispatch:true,flight:{}};}};
}
test('ready optional return borrows once, original seat and future departure remain independent',async()=>{
 const x=rig('present');x.paint();await tick();x.paint();await tick();
 x.flight();x.paint();assert.deepEqual(x.traces.slice(-3),['paired-return','base','paired-return-coowned']);
 x.dispatch();x.paint();assert.deepEqual(x.traces.slice(-3),['paired-return-disposed','original-front-disposed','base']);
});
test('missing or late optional data leaves the existing frontage and does not activate mid-flight',async()=>{
 for(const scenario of ['absent','late'] as const){
  const x=rig(scenario);x.paint();await tick();x.paint();await tick();x.flight();x.paint();
  assert.deepEqual(x.traces.slice(-3),['original-front','base','original-front-coowned']);
  x.finish();await tick();x.paint();
  assert.deepEqual(x.traces.slice(-3),['original-front','base','original-front-coowned']);
  assert.equal(x.traces.filter(a=>a==='upgrade-request').length,1);
 }
});
