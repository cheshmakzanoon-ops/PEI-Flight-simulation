import assert from 'node:assert/strict';
import test from 'node:test';
import {QueensWallSeat} from '../src/render/queens-harbour-walls/seat.ts';
const next=()=>new Promise(r=>setImmediate(r));
function fixture(delayed=false){
 const flight={},mesh={},geometry={}; let f={mode:'dispatch',flight,dispatch:true,active:false,inRaster:true},now=true;
 const source=()=>({mesh,wire:new ArrayBuffer(0),current:()=>now});
 const stats={prepare:0,stock:0,paint:0,coop:0,disposed:0,restored:0,signal:null};
 let ready,borrowed=false,forwarded=0,finish=()=>{};
 const a={live:()=>stats.disposed===0,draw(permit,stock){
  assert.ok(permit());borrowed=true;stats.paint++;
  try{stock();}finally{borrowed=false;stats.restored++;}
  return true;
 },cooperate(owner,g,forward){
  if(!borrowed)return false;
  assert.equal(owner,mesh);assert.equal(g,geometry);forward({});stats.coop++;return true;
 },dispose(){stats.disposed++;}};
 const seat=new QueensWallSeat({renderer:{},camera:{},scene:{},source,frame:()=>f,
  prepare:async config=>{stats.prepare++;stats.signal=config.signal;ready=config.permit;
   if(delayed)await new Promise(r=>finish=r);
   return a;
  }});
 const paint=()=>seat.paint(()=>{stats.stock++;
  seat.cooperate(mesh,geometry,()=>forwarded++);
 });
 const activate=(id=flight)=>{f={mode:'flight',flight:id,dispatch:false,active:true,inRaster:true};};
 return {seat,stats,paint,activate,finish:()=>finish(),update:q=>{f={...f,...q};},current:()=>ready(),forwarded:()=>forwarded,
  evict:()=>now=false};
}
test('old draw always runs in dispatch, loans only same true active flight and when raster is known',async()=>{
 const x=fixture();x.paint();x.paint();
 assert.equal(x.stats.prepare,1);assert.equal(x.seat.phase,'waiting');assert.ok(x.current());
 await next();assert.equal(x.seat.phase,'ready');
 x.activate();x.paint();assert.equal(x.seat.phase,'active');assert.equal(x.forwarded(),1);
 x.update({inRaster:false});x.paint();assert.equal(x.forwarded(),1);
 x.update({mode:'paused',inRaster:true});x.paint();assert.equal(x.forwarded(),2);
 assert.equal(x.stats.paint,2);assert.equal(x.stats.stock,5);assert.equal(x.stats.restored,2);
 x.activate({});x.paint();assert.equal(x.forwarded(),2);assert.equal(x.stats.disposed,1);
});
test('early click never waits for late artwork and consumes no artwork draw',async()=>{
 const x=fixture(true);x.paint();assert.ok(x.current());
 x.activate();x.paint();assert.ok(x.stats.signal.aborted);assert.equal(x.forwarded(),0);
 x.finish();await next();x.paint();assert.equal(x.stats.disposed,1);assert.equal(x.forwarded(),0);assert.equal(x.stats.stock,3);
});
test('new dispatch after ordinary exit admits a separate attempt',async()=>{
 const x=fixture();x.paint();await next();x.activate();x.paint();
 x.update({active:false,mode:'map'});x.paint();assert.equal(x.stats.disposed,1);
 x.update({mode:'dispatch',dispatch:true});x.paint();x.paint();
 assert.equal(x.stats.prepare,2);assert.equal(x.stats.stock,5);
});
test('forced context loss releases actor and suppresses all later lending',async()=>{
 const x=fixture();x.paint();await next();x.activate();x.paint();
 x.seat.dispose();x.paint();assert.equal(x.seat.phase,'inactive');assert.equal(x.stats.disposed,1);
 assert.equal(x.stats.prepare,1);assert.equal(x.forwarded(),1);
});
test('native render exception is not replayed or swallowed',async()=>{
 const x=fixture();x.paint();await next();x.activate();
 const e=new Error('native failure');let calls=0;
 assert.throws(()=>x.seat.paint(()=>{calls++;throw e;}),q=>q===e);
 assert.equal(calls,1);assert.equal(x.stats.restored,1);
 assert.equal(x.seat.cooperate({}, {},()=>{}),false);
});

test('real Buildings observer can simultaneously read Summerside and Queens without claiming the same buffer',async()=>{
 const [{Buildings},{Mesh,Scene,BufferGeometry,ShaderMaterial}] = await Promise.all([
   import('../src/render/buildings.ts'),import('three')]);
 const scene=new Scene(),summer=new Mesh(new BufferGeometry(),new ShaderMaterial()),queen=new Mesh(new BufferGeometry(),new ShaderMaterial());
 scene.add(summer,queen);
 const live=Object.create(Buildings.prototype);Object.assign(live,{scene,
  atlasHash:'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557',
  wanted:new Set(['q032001','q12000111']),meshes:new Map([['q032001',summer],['q12000111',queen]])});
 const s=live.observeSpinnakersFacadeOwner(),q=live.observeQueensWaterfrontWallOwner();
 assert.notEqual(live.queensWallOwnerObserver,live.waterfrontOwnerObserver);
 assert.equal(live.queensWallOwnerObserver.id,'q12000111');assert.equal(live.waterfrontOwnerObserver.id,'q032001');
 const sb=new ArrayBuffer(4),qb=new ArrayBuffer(8);
 Object.assign(live.waterfrontOwnerObserver,{content:sb,mesh:summer});
 Object.assign(live.queensWallOwnerObserver,{content:qb,mesh:queen});
 assert.equal(s().wire,sb);assert.equal(q().wire,qb);assert.equal(q().current(),true);
 scene.remove(queen);assert.equal(q(),undefined);assert.equal(s().mesh,summer);assert.equal(s().current(),true);
});

test('selected wall asset exactly matches independently reviewed compressed and raw pins',async()=>{
 const [{PINS:q},{readFile},{gunzipSync},{createHash}]=await Promise.all([
  import('../src/render/queens-harbour-walls/pins.generated.ts'),import('node:fs/promises'),import('node:zlib'),import('node:crypto')]);
 const sha=x=>createHash('sha256').update(x).digest('hex');
 const file=await readFile(new URL('../src/render/queens-harbour-walls/QUEENS-HARBOUR-FACE.rgpack',import.meta.url));
 assert.equal(sha(file),q.transferSHA);assert.equal(file.length,q.transferBytes);
 const raw=gunzipSync(file);assert.equal(sha(raw),q.rawSHA);assert.equal(raw.length,q.rawBytes);
 assert.deepEqual(q.removed,[79098,79101]);assert.equal(q.retained,79626);assert.equal(q.art,810);
 for(const role of q.attrs)assert.equal(sha(raw.subarray(role.offset,role.offset+role.bytes)),role.sha);
});
