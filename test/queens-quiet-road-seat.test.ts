import assert from 'node:assert/strict';
import test from 'node:test';
import {QueensQuietRoadSeat} from '../src/render/queens-road-finish/seat.ts';
import type {QuietRoadAdapter,QuietRoadSetup} from '../src/render/queens-road-finish/actor.ts';
type Config=ConstructorParameters<typeof QueensQuietRoadSeat>[0];
const defer=<T>()=>{let resolve!:(v:T)=>void;const promise=new Promise<T>(r=>{resolve=r;});return {resolve,promise};};
const step=()=>new Promise<void>(r=>setImmediate(r));
function create(){
 let f={permitted:true,dispatch:true,strength:1,clock:0},live=true,ready=true;
 const actions:string[]=[],gains:number[]=[],calls:{x:QuietRoadSetup;complete:(a?:QuietRoadAdapter)=>void}[]=[];
 const a:QuietRoadAdapter={live:()=>live,dispose:()=>{actions.push('retire');},paint(body,gain){
  if(gain!==undefined)gains.push(gain);
  actions.push('road');return apron.paint(body),{status:'loaned',restored:true};
 }};
 const apron={paint(body:()=>void){actions.push('apron');body();}};
 const source={} as NonNullable<ReturnType<Config['source']>>;
 const seat=new QueensQuietRoadSeat({
  frame:()=>f,source:()=>ready?source:undefined,apron,
 } as unknown as Config,x=>{const d=defer<QuietRoadAdapter|undefined>();calls.push({x,complete:d.resolve});return d.promise;});
 const paint=()=>seat.paint(()=>{actions.push('world');});
 const set=(part:Partial<typeof f>)=>{f={...f,...part};};
 return {a,actions,calls,gains,paint,set,seat,missing:()=>{ready=false;},stale:()=>{live=false;}};
}
test('Dispatch remains stock; warm ready artwork uses existing apron exactly once',async()=>{
 const z=create();z.paint();z.paint();
 assert.deepEqual(z.actions,['apron','world','apron','world']);assert.equal(z.calls.length,1);
 z.calls[0].complete(z.a);await step();z.paint();assert.deepEqual(z.actions.slice(-2),['apron','world']);
 z.set({dispatch:false});z.paint();
 assert.deepEqual(z.actions.slice(-3),['road','apron','world']);assert.deepEqual(z.gains,[1]);
});
test('leaving scope aborts pending preparation and disposes an old late actor',async()=>{
 const z=create();z.paint();const a=z.calls[0];
 z.set({permitted:false});z.paint();assert.equal(a.x.signal.aborted,true);
 z.set({permitted:true});z.paint();assert.equal(z.calls.length,2);
 a.complete(z.a);await step();
 assert.equal(z.actions.filter(x=>x==='retire').length,1);
 assert.equal(z.calls[1].x.signal.aborted,false);
 z.set({dispatch:false});z.paint();assert.deepEqual(z.gains,[]);
});
test('normal late admission blends from zero instead of abruptly changing road',async()=>{
 const z=create();z.set({dispatch:false,clock:5});z.paint();z.calls[0].complete(z.a);await step();z.paint();
 assert.deepEqual(z.gains,[]);
 z.set({clock:5.375,strength:.8});z.paint();assert.deepEqual(z.gains,[.4]);
 z.set({clock:5.75,strength:.5});z.paint();assert.deepEqual(z.gains,[.4,.5]);
 z.set({strength:0});z.paint();assert.deepEqual(z.actions.slice(-2),['apron','world']);
});
test('a missing or newly stale owner never suppresses ordinary scenery',async()=>{
 const z=create();z.paint();z.calls[0].complete(z.a);await step();z.set({dispatch:false});
 z.missing();z.stale();z.paint();
 assert.deepEqual(z.actions.slice(-3),['retire','apron','world']);
 z.seat.dispose();z.paint();assert.deepEqual(z.actions.slice(-2),['apron','world']);
});
