import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BufferAttribute,BufferGeometry,Group,Mesh,MeshBasicMaterial,Scene} from 'three';
import {BLOCK} from '../src/render/summerside-block/authority.ts';
import {candidateIndex,decodeTail} from '../src/render/summerside-block/lease.ts';
import {lendBlock} from '../src/render/summerside-block/lender.ts';
import {SummersideBlock} from '../src/render/summerside-block/session.ts';
const hash=a=>createHash('sha256').update(a).digest('hex');
test('the signed four-shell suffix decodes, the published triangle prefix is exact, and production has no private probe',async()=>{
 let q=new Uint8Array(read('src/render/summerside-block/authored-4shells.sp4pack'));assert.equal(hash(q),BLOCK.tail.gzip);
 assert(await decodeTail(q));q[17]^=3;assert.equal(await decodeTail(q),undefined);
 const e=Buffer.from(candidateIndex().buffer);assert.equal(hash(e),BLOCK.candidateE.sha);
 assert.equal(hash(e.subarray(0,BLOCK.S.E.rows*4)),BLOCK.S.E.sha);
 for(const n of readdirSync('src/render/summerside-block').filter(n=>n.endsWith('.ts'))){
  assert(!/readPixels|getBufferSubData|roleOnly|__PEI|camera\.lookAt|readCut|NativeReady/.test(read('src/render/summerside-block/'+n,'utf8')),n);
 }
});
function kernel(){
 const r={info:{render:{frame:3,calls:0}}};
 const scene=new Scene(),cam={},x=new MeshBasicMaterial(),candidateMaterial=new MeshBasicMaterial(),stockActor=new Group(),namedStation=new Group();
 scene.add(stockActor,namedStation);
 const shape=(n,index=false)=>{
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(3*(index?3:n)),3,false));
  if(index)g.setIndex(new BufferAttribute(new Uint16Array(n),1,false));return g;
 };
 const node=(n,index=false)=>{const geometry=shape(n,index),mesh=new Mesh(geometry,x);scene.add(mesh);return {geometry,mesh,material:x};};
 const p={ground:node(75264,true),walk:node(6492),road:node(14163)},old=node(21),existing=node(2616),optional=shape(12);
 let closed=0,used=0,okay=true;const guard={visible:false};const noErrors=()=>true;
 const called=[];
 const base=function(camera,sc,g,m,o,group){
  called.push([o,g,m]);
  if(g!==miss&&this===r)r.info.render.calls++;
  if(o===thrown)throw Error('foreign renderer exception');
 };
 let miss,thrown=false;
 r.renderBufferDirect=base;
 const q={object:old.mesh,geometry:old.geometry,material:old.material,group:null},inc={object:existing.mesh,geometry:existing.geometry,material:x,group:null};
 const list={opaque:[q,inc],transparent:[],transmissive:[]};
 r.renderLists={get:()=>list};const bodies=[];
 const c={direct:base,readyNow:()=>okay&&!guard.visible,current:()=>okay,inMount:()=>stockActor.parent===scene&&namedStation.parent===scene,
  carrier:guard,stock:x,g:optional,art:candidateMaterial,borrowForOnePaint:()=>{used++;return ()=>closed++;}};
 const mount={mesh:old.mesh,remainder:old.geometry,incumbent:existing.mesh,shape:{id:'wharf-and-station-ordinary',out:69591,outSha:BLOCK.S.E.sha}};
 const draw=(o)=>r.renderBufferDirect(cam,scene,o.geometry,o.material??x,o.mesh??o,null);
 const body=(order=[p.ground,p.walk,p.road,old,existing])=>()=>{
  bodies.push(1);r.info.render.frame++;r.info.render.calls=0;order.forEach(draw);
 };
 return {r,scene,cam,p,old,existing,c,mount,list,base,called,body,bodies,guard,
  run(order){return lendBlock(r,scene,cam,c,mount,p,body(order));},
  allow(x){okay=x;},omit(g){miss=g;},fault(o){thrown=o;},state:()=>({used,closed}),removeStation:()=>scene.remove(namedStation)};
}
test('real G/W/R renderer-return receipts must precede exact current sorted Q; existing /264 remains raw',()=>{
 const x=kernel();
 assert.equal(x.run(),'authored');
 assert.equal(x.bodies.length,1);assert.equal(x.called.length,5);
 assert.deepEqual(x.called[3],[x.old.mesh,x.c.g,x.c.art]);
 assert.deepEqual(x.called[4],[x.existing.mesh,x.existing.geometry,x.existing.material]);
 assert.deepEqual(x.list.opaque[0],{object:x.old.mesh,geometry:x.old.geometry,material:x.old.material,group:null});
 assert.deepEqual(x.state(),{used:1,closed:1});
 assert.equal(x.r.renderBufferDirect,x.base);assert.equal(x.guard.visible,false);
});
test('receipt intent without actual draw or wrong order has no authority to replace Q',()=>{
 let x=kernel();x.omit(x.p.road.geometry);assert.equal(x.run(),'ordinary');
 assert.equal(x.called[3][1],x.old.geometry);assert.equal(x.bodies.length,1);
 x=kernel();assert.equal(x.run([x.p.ground,x.p.road,x.p.walk,x.old,x.existing]),'ordinary');
 assert.equal(x.called[3][1],x.old.geometry);assert.equal(x.bodies.length,1);
 x=kernel();assert.equal(x.run([x.p.ground,x.p.walk,x.old,x.p.road,x.existing]),'ordinary');
 assert.equal(x.called[2][1],x.old.geometry);assert.equal(x.bodies.length,1);
});
test('legitimately culled stock does not cause another paint or artificially draw /264 or Q',()=>{
 let x=kernel();x.list.opaque.pop();assert.equal(x.run([x.p.ground,x.p.walk,x.p.road,x.old]),'not-visible');
 assert.deepEqual(x.called[3],[x.old.mesh,x.old.geometry,x.old.material]);assert.equal(x.called.length,4);
 x=kernel();x.list.opaque.shift();assert.equal(x.run([x.p.ground,x.p.walk,x.p.road,x.existing]),'not-visible');
 assert.equal(x.called.length,4);assert.equal(x.called[3][0],x.existing.mesh);
});
test('lost resident root, old sorted mismatch, and foreign wrapper all leave stock, never change existing graphics',()=>{
 let x=kernel();x.removeStation();assert.equal(x.run(),'ordinary');assert.deepEqual(x.state(),{used:0,closed:0});
 assert.equal(x.called[3][1],x.old.geometry);
 x=kernel();x.list.opaque[0].geometry=x.existing.geometry;assert.equal(x.run(),'ordinary');
 assert.equal(x.called[3][1],x.old.geometry);
 x=kernel();const f=x.r.renderBufferDirect=function(...a){return x.base.apply(this,a);};
 assert.equal(x.run(),'ordinary');assert.equal(x.r.renderBufferDirect,f);assert.equal(x.bodies.length,1);
});
test('a true world exception and unmount do not replay the original renderer',()=>{
 const x=kernel();x.fault(x.old.mesh);assert.throws(()=>x.run(),/foreign renderer exception/);
 assert.equal(x.bodies.length,1);assert.equal(x.r.renderBufferDirect,x.base);assert.equal(x.guard.visible,false);assert.deepEqual(x.state(),{used:1,closed:1});
 const y=kernel();assert.equal(lendBlock(y.r,y.scene,y.cam,y.c,y.mount,y.p,()=>{y.removeStation();y.body()();}),'ordinary');
 assert.equal(y.bodies.length,1);assert.equal(y.called[3][1],y.old.geometry);assert.equal(y.r.renderBufferDirect,y.base);assert.equal(y.guard.visible,false);
});
const wire=()=>({mesh:{},wire:new ArrayBuffer(4),current:()=>true});
const settled=()=>new Promise(q=>setImmediate(q));
const fake=()=>{
 let disposed=0;const ready=()=>disposed===0;
 return {readyNow:ready,dispose(){disposed++;},disposals:()=>disposed};
};
test('HTTP-404-like empty intake stays stock and next genuine Dispatch is independent',async()=>{
 const jobs=[];let supported=true,frames=0;
 const actor=new SummersideBlock({},new Scene(),{},()=>supported,async pick=>{jobs.push(pick);return jobs.length===1?undefined:fake();});
 const s=wire(),f={};
 actor.afterDispatch(s,false,true);actor.afterDispatch(s,true,false);assert.equal(jobs.length,0);
 actor.afterDispatch(s,true,true);await settled();
 assert.equal(jobs.length,1);assert.equal(actor.begin(true,true),undefined);assert.equal(actor.painter(f,true,()=>{}),undefined);
 actor.afterDispatch(s,true,true);await settled();assert.equal(jobs.length,1);
 actor.reset();actor.afterDispatch(s,true,true);await settled();
 assert.equal(jobs.length,2);const c=actor.begin(true,true);assert(c);c(f);
 const paint=actor.painter(f,true,()=>undefined);assert(paint);paint({},()=>frames++);assert.equal(frames,1);
 supported=false;assert.equal(actor.painter(f,true,()=>{}),undefined);assert(jobs[1].signal.aborted);
});
test('late async completion, old /264 miss, and unsupported view cannot activate launched art',async()=>{
 const jobs=[];const a=new SummersideBlock({},new Scene(),{},()=>true,async q=>await new Promise(res=>jobs.push({q,res})));
 const f={},s=wire();
 a.afterDispatch(s,true,true);assert.equal(a.begin(true,true),undefined);assert(jobs[0].q.signal.aborted);
 const exp=fake();jobs[0].res(exp);await settled();assert.equal(exp.disposals(),1);assert.equal(a.painter(f,true,()=>{}),undefined);
 a.reset();a.afterDispatch(s,true,true);const x=fake();jobs[1].res(x);await settled();
 assert.equal(a.begin(true,false),undefined);assert.equal(x.disposals(),1);assert.equal(a.painter(f,true,()=>{}),undefined);
});
test('real held Begin does not replay, old owner loss disposes one optional object only',async()=>{
 const a1=fake(),s=wire(),f={},wrong={};
 const a=new SummersideBlock({},new Scene(),{},()=>true,async()=>a1);
 a.afterDispatch(s,true,true);await settled();
 const begin=a.begin(true,true);assert(begin);begin(f);
 assert(a.painter(f,true,()=>undefined));assert.equal(a.painter(wrong,true,()=>undefined),undefined);assert.equal(a1.disposals(),1);
 a.reset(false);assert.equal(a1.disposals(),1);
});
import {readBlockAsset} from '../src/render/summerside-block/lease.ts';
test('authored intake has exactly one optional response; actual 404, altered/external or canceled bytes stay absent',async()=>{
 const a=new AbortController(),pack=read('src/render/summerside-block/authored-4shells.sp4pack');
 let requests=0;
 const miss=async(u,o)=>{
  requests++;assert.equal(o.signal,a.signal);assert.equal(o.redirect,'error');assert.equal(o.credentials,'same-origin');
  return new Response(null,{status:404});
 };
 assert.equal(await readBlockAsset(a.signal,'null',miss),undefined);
 assert.equal(requests,1);
 const reply=async(u,o)=>{
  requests++;
  const raw=new Response(pack,{status:200});
  Object.defineProperty(raw,'url',{value:u.href});
  return raw;
 };
 const ok=await readBlockAsset(a.signal,'null',reply);assert(ok?.position?.count===2658);
 assert.equal(await readBlockAsset(a.signal,'https://not-the-scene.example',reply),undefined);
 assert.equal(requests,2);
 a.abort();
 assert.equal(await readBlockAsset(a.signal,'null',reply),undefined);
 assert.equal(requests,2);
});
function liveProductTest() {
 const x=kernel(),s=wire(),f={};let binds=0,retired=0;
 const actor=new SummersideBlock(x.r,x.scene,x.cam,()=>true,async()=>{
  binds++;
  return {...x.c,dispose:()=>retired++};
 });
 return {x,s,f,actor,metrics:()=>[binds,retired]};
}
function bodyFrom(actor,x,f,peers,order){
 const draw=x.body(order);
 const p=actor.painter(f,true,peers);
 if(p)p(x.mount,draw);else draw();
 return x.called.filter(a=>a[0]===x.old.mesh).at(-1)[1];
}
test('same armed departure after missing actual R with physical Q/264 becomes V3→stock→stock and can recover only in a new Dispatch',async()=>{
 const {x,s,f,actor,metrics}=liveProductTest(),p=()=>x.p;
 actor.afterDispatch(s,true,true);await settled();actor.begin(true,true)(f);
 assert.equal(bodyFrom(actor,x,f,p),x.c.g);
 assert.equal(bodyFrom(actor,x,f,p,[x.p.ground,x.p.walk,x.old,x.existing]),x.old.geometry);
 assert.deepEqual(metrics(),[1,1]);
 assert.equal(bodyFrom(actor,x,f,p),x.old.geometry);
 assert.equal(x.bodies.length,3);
 assert.equal(x.r.renderBufferDirect,x.base);
 assert.equal(x.called.filter(a=>a[0]===x.existing.mesh).length,3);
 assert(x.called.filter(a=>a[0]===x.existing.mesh).every(a=>a[1]===x.existing.geometry&&a[2]===x.existing.material));
 actor.afterDispatch(s,true,true);await settled();assert.equal(actor.begin(true,true),undefined);
 actor.reset();actor.afterDispatch(s,true,true);await settled();const f2={};actor.begin(true,true)(f2);
 assert.equal(bodyFrom(actor,x,f2,p),x.c.g);assert.deepEqual(metrics(),[2,1]);assert.equal(x.bodies.length,4);
 actor.reset();
});
test('same armed departure after undefined or throwing exact receiver getter becomes V3→stock→stock, body once with each legacy /264',async()=>{
 for(const lose of [()=>undefined,()=>{throw Error('lost signed peer pointer');}]){
  const {x,s,f,actor,metrics}=liveProductTest(),p=()=>x.p;
  actor.afterDispatch(s,true,true);await settled();actor.begin(true,true)(f);
  assert.equal(bodyFrom(actor,x,f,p),x.c.g);
  assert.equal(bodyFrom(actor,x,f,lose),x.old.geometry);
  assert.deepEqual(metrics(),[1,1]);
  assert.equal(bodyFrom(actor,x,f,p),x.old.geometry);
  assert.equal(x.bodies.length,3);assert.equal(x.called.filter(a=>a[0]===x.existing.mesh).length,3);
  assert.equal(x.r.renderBufferDirect,x.base);
 }
});
test('true culling of one resident actor may naturally become visible again with the same prepared lease',async()=>{
 const {x,s,f,actor,metrics}=liveProductTest(),p=()=>x.p;
 actor.afterDispatch(s,true,true);await settled();actor.begin(true,true)(f);
 assert.equal(bodyFrom(actor,x,f,p),x.c.g);
 const inc=x.list.opaque.pop();
 assert.equal(bodyFrom(actor,x,f,p,[x.p.ground,x.p.walk,x.p.road,x.old]),x.old.geometry);
 assert.deepEqual(metrics(),[1,0]);
 x.list.opaque.push(inc);
 assert.equal(bodyFrom(actor,x,f,p),x.c.g);assert.equal(x.bodies.length,3);
 actor.reset();
});
