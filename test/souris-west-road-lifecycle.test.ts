import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BufferAttribute,BufferGeometry,MeshBasicMaterial,MeshStandardMaterial,Mesh,PerspectiveCamera,Scene,ShaderMaterial} from 'three';
import {makeSourisWestRoadSession} from '../src/render/souris-west-road/session.ts';
import {lendSourisSortedRoadMaterial} from '../src/render/souris-west-road/souris-r-sorted-material.ts';
import {makePostSide4Draw} from '../src/render/souris-west-art/post-side4-draw.ts';
import {hasSourisWestRoadReview} from '../src/render/souris-west-road/review.ts';
const tick=()=>new Promise(queueMicrotask);
async function flush(){for(let k=0;k<10;k++)await tick();}
const always=()=>true;
function fake(){
 const scene=new Scene(),camera=new PerspectiveCamera();
 const RG=new BufferGeometry();
 RG.setAttribute('position',new BufferAttribute(new Float32Array(8424*3),3));
 RG.setAttribute('roadSurface',new BufferAttribute(new Int8Array(8424*2),2,true));
 const rm=new MeshStandardMaterial(),rart=rm.clone(),qr=new BufferGeometry(),qa=new BufferGeometry(),
  qstock=new ShaderMaterial(),qart=new ShaderMaterial(),cm=new MeshBasicMaterial({visible:false});
 const road=new Mesh(RG,rm),q=new Mesh(qr,qstock),carrier=new Mesh(qa,cm);
 carrier.visible=false;carrier.frustumCulled=false;scene.add(road,q,carrier);
 const row=(object,geometry,material)=>({object,geometry,material,group:null});
 const rows=[row(road,RG,rm),row(q,qr,qstock)];
 const list={opaque:rows.slice(),transparent:[],transmissive:[],sort(){assert.equal(this,list);}},
  out=[],sort=list.sort,base=function(camera0,scene0,g,m,mesh,group){
   assert.equal(camera0,camera);assert.equal(scene0,scene);assert.equal(group,null);
   renderer.info.render.calls++;
   out.push({g,m,mesh});
  };
 const renderer={info:{render:{frame:0,calls:0}},renderLists:{get:()=>list},renderBufferDirect:base};
 const h={},f={},roadActor=makeSourisWestRoadSession();
 let p='dispatch',own=undefined,permit=true,reserves=0,retired=0,worldCalls=0,stamps=0;
 let generation,error;
 const qpart={source:qr,art:qa,material:qart,carrier,current:always};
 const qActor=makePostSide4Draw({renderer,scene,camera,owner:q,sourceMaterial:qstock,branch:()=>qpart,permit:always});
 const nativeBody=()=>{
  worldCalls++;
  renderer.info.render.frame++;
  renderer.info.render.calls=0;
  list.sort();
  if(generation)generation();
  if(error)throw error;
  for(const rr of list.opaque)renderer.renderBufferDirect(camera,scene,rr.geometry,rr.material,rr.object,rr.group);
 };
 const Rlease={
   live:()=>own===true,reserve:()=>p==='dispatch'&&own===true&&!!++reserves,
   paint:(ok,body)=>{stamps++;return lendSourisSortedRoadMaterial(renderer,scene,camera,{mesh:road,geometry:RG,original:rm,detail:rart},ok,body);},
   dispose(){retired++;}
 };
 const dispatch=()=>p==='dispatch'&&permit;
 const start=(trusted=true,flight=f,host=h)=>{
  roadActor.seal(host,trusted);
  // This is when old trusted Side4 has entered active while UI has not yet
  // entered flight. The road must not reread its dispatch-only predicate.
  p='host-active';
  roadActor.begin(host,flight);p='flight';
 };
 function world(qActive=true,f0=f,h0=h){
  roadActor.paint(h0,f0,()=>p==='flight'&&permit,()=>qActive?qActor.paint(nativeBody):nativeBody());
 }
 const clean=()=>{
  assert.equal(renderer.renderBufferDirect,base);
  assert.equal(list.sort,sort);
  assert.equal(road.material,rm);
  assert.equal(rows[0].material,rm);
  assert.equal(rows[0].geometry,RG);
  assert.equal(q.material,qstock);
  assert.equal(rows[1].material,qstock);
  assert.equal(rows[1].geometry,qr);
  assert.equal(carrier.visible,false);
 };
 return {h,f,roadActor,dispatch,start,world,clean,out,rows,road,q,rm,rart,qr,qa,qstock,qart,list,
  get retired(){return retired;},get calls(){return worldCalls;},get reserves(){return reserves;},get paints(){return stamps;},
  allow:()=>{own=true;},deny:()=>{permit=false;},
  changeBody:(x,fn)=>{error=x;generation=fn;},
  resume:()=>{p='dispatch';permit=true;},Rlease};
}
async function warm(target,prepare=async()=>target.Rlease,host=target.h){
 target.allow();target.roadActor.warm(host,target.dispatch,prepare);await flush();
}
function seen(t,roadMat,qMat,qGeom) {
 assert.deepEqual(t.out.slice(-2),[{g:t.road.geometry,m:roadMat,mesh:t.road},{g:qGeom,m:qMat,mesh:t.q}]);
 t.clean();
}
test('the exact Souris material has a valid checked-in review witness',()=>{
 assert.equal(hasSourisWestRoadReview(),true);
});
test('coexist in nested original Q drawer and a Q-only missing asset both yield exactly one real sorted material loan',async()=>{
 for(const qAvailable of [true,false]){
  const t=fake();await warm(t);t.start();t.world(qAvailable);
  seen(t,t.rart,qAvailable?t.qart:t.qstock,qAvailable?t.qa:t.qr);
  assert.equal(t.calls,1);assert.equal(t.reserves,1);assert.equal(t.paints,1);
  assert.equal(t.retired,0);t.roadActor.retire();assert.equal(t.retired,1);
 }
});
test('no in-flight adoption when optional assembly resolves too late or the Begin is not trusted',async()=>{
 for(const exactClick of [true,false]){
  const t=fake();let finish,signal;
  await warm(t,s=>{signal=s;return new Promise(r=>{finish=r;});});
  assert.equal(signal.aborted,false);t.start(exactClick);assert.equal(signal.aborted,true);
  finish(t.Rlease);await flush();
  t.world();seen(t,t.rm,t.qart,t.qa);
  assert.equal(t.calls,1);assert.equal(t.paints,0);assert.equal(t.retired,1);
 }
});
test('road cull is not a loss; resize and wrong flight really retire without hurting Q',async()=>{
 for(const stale of [false,true]){
  const t=fake();await warm(t);t.start();
  t.list.opaque.shift();t.world();assert.equal(t.retired,0);
  assert.equal(t.out.at(-1).m,t.qart);t.clean();
  t.list.opaque.unshift(t.rows[0]);t.world();seen(t,t.rart,t.qart,t.qa);
  if(stale)t.world(true,{});else{t.deny();t.world();}
  seen(t,t.rm,t.qart,t.qa);assert.equal(t.retired,1);
  t.world();seen(t,t.rm,t.qart,t.qa);assert.equal(t.calls,4);
 }
});
test('foreign throw restores both delegates without replay and later true dispatch may request a fresh host',async()=>{
 const t=fake();await warm(t);t.start();t.changeBody(Error('exact foreign ordinary throw'));
 assert.throws(()=>t.world(),/exact foreign ordinary throw/);
 t.clean();assert.equal(t.calls,1);assert.equal(t.retired,1);
 t.changeBody(undefined);t.world();seen(t,t.rm,t.qart,t.qa);
 t.resume();await warm(t);t.start();t.world();seen(t,t.rm,t.qart,t.qa);
 t.resume();const h={},f={};await warm(t,async()=>t.Rlease,h);t.start(true,f,h);t.world(true,f,h);
 seen(t,t.rart,t.qart,t.qa);
 t.roadActor.retire();assert.equal(t.retired,2);
});
test('synchronous retirement defers material disposal until the one already entered world paint unwinds',async()=>{
 const t=fake();await warm(t);
 t.start();
 t.changeBody(undefined,()=>{
  t.roadActor.retire();assert.equal(t.retired,0,'do not dispose currently borrowed material');
 });
 t.world();seen(t,t.rart,t.qart,t.qa);
 assert.equal(t.calls,1);assert.equal(t.retired,1);
 t.changeBody(undefined);t.world();seen(t,t.rm,t.qart,t.qa);
 assert.equal(t.calls,2);assert.equal(t.retired,1);
});
