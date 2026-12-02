import assert from'node:assert/strict';
import {test}from'node:test';
import {BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial,PerspectiveCamera,Scene,ShaderMaterial}from'three';
import {composeGeometry,decodeBlockTail}from'../src/render/kensington-victorian-block/compose.ts';
import {BLOCK}from'../src/render/kensington-victorian-block/recipe.generated.ts';
import {CAVITIES_GZIP}from'../src/render/kensington-victorian-block/pack.generated.ts';
import {paintVictorianBlock}from'../src/render/kensington-victorian-block/sorted-private.ts';
import {cameraInBlockSurvey,positionInBlockSurvey}from'../src/render/kensington-victorian-block/prepare.ts';
const on=()=>true,off=()=>false;
test('decodes all six signed cavity lanes, and rejects corrupt or unavailable optional data',async()=>{
 const bank=await decodeBlockTail(CAVITIES_GZIP,on);
 assert.ok(bank);
 const b=Buffer.from(CAVITIES_GZIP,'base64');b[33]^=1;
 assert.equal(await decodeBlockTail(b.toString('base64'),on),undefined);
 assert.equal(await decodeBlockTail(CAVITIES_GZIP,off),undefined);
});
test('a stock-sized building with wrong physical bytes is not replaced',async()=>{
 const g=new BufferGeometry();
 for(const spec of BLOCK.tail){
  const data=spec.type==='u8'?new Uint8Array(28686*spec.width):new Float32Array(28686*spec.width);
  g.setAttribute(spec.name,new BufferAttribute(data,spec.width));
 }
 const handler=g.getAttribute('position');
 assert.equal(await composeGeometry(g,on),undefined);
 assert.equal(g.getAttribute('position'),handler);
 g.setDrawRange(0,28686);
 assert.equal(await composeGeometry(g,on),undefined);
});
test('only the actual near-pose corridor can ask for the new draw; orientation and 1× projection are signed',()=>{
 for(const a of BLOCK.keeper){
  const c=new PerspectiveCamera(53,1200/760,.08,350000);
  c.position.fromArray(a.eye);c.matrixWorldInverse.fromArray(a.V);c.projectionMatrix.fromArray(a.P);
  assert(cameraInBlockSurvey(c));
  assert(!positionInBlockSurvey(c.position.x+1.2,c.position.y,c.position.z));
  c.matrixWorldInverse.elements[0]+=.015;assert(!cameraInBlockSurvey(c));
  c.matrixWorldInverse.fromArray(a.V);c.projectionMatrix.elements[0]+=.01;assert(!cameraInBlockSurvey(c));
 }
});
function harness(){
 const s=new Scene(),c=new PerspectiveCamera(),g=()=>new BufferGeometry();
 const arr=n=>g().setAttribute('position',new BufferAttribute(new Float32Array(n*3),3));
 const old=new Mesh(arr(28686),new ShaderMaterial()),geom=arr(29886),carrier=new Mesh(geom,new MeshBasicMaterial({visible:false}));
 carrier.visible=false;carrier.frustumCulled=false;s.add(old,carrier);
 const G=new Mesh(arr(12769),new ShaderMaterial()),R=new Mesh(arr(9258),new ShaderMaterial());s.add(G,R);
 const row=[G,old,R].map(object=>({object,geometry:object.geometry,material:object.material,group:null}));
 let good=true,pose=true,ing=true,ingR=true,body=0;
 const calls=[], list={opaque:row,transparent:[],transmissive:[]};
 const renderer={info:{render:{calls:0,frame:0}},renderLists:{get:()=>list},
  renderBufferDirect(c,s,g,m,o,v){calls.push({g,m,o});this.info.render.calls++;}};
 const direct=renderer.renderBufferDirect;
 const e1={role:'Q',owner:old,parent:s,source:old.geometry,original:old.material,geometry:old.geometry,
  material:old.material.clone(),armed:on,valid:on};
 const b={...e1,carrier,geometry:geom,material:old.material.clone(),valid:()=>good,
  armed:()=>good&&!carrier.visible,pose:()=>pose,peers:{G:{owner:G,exists:()=>ing},R:{owner:R,exists:()=>ingR}}};
 const one=x=>renderer.renderBufferDirect(c,s,x.geometry,x.material,x,null);
 const run=(actions=(..._)=>{one(G);one(old);one(R);})=>paintVictorianBlock(renderer,s,c,e1,b,()=>renderer.renderBufferDirect===direct,on,()=>{
  body++;renderer.info.render.frame++;assert(carrier.visible);actions();
 });
 return {run,one,body:()=>body,carrier,original:old,e1,b,renderer,direct,scene:s,calls,G,R,list,
  setPose:x=>{pose=x;},setGood:x=>{good=x;},setR:x=>{ingR=x;},setG:x=>{ing=x;}};
}
test('one issued outline at the stock Q slot; original G and R physically return unchanged',()=>{
 const a=harness();assert.deepEqual(a.run(),{restored:true,state:'block'});assert.equal(a.body(),1);
 assert.deepEqual(a.calls.map(x=>x.o),[a.G,a.original,a.R]);
 assert.deepEqual(a.calls.map(x=>x.g),[a.G.geometry,a.b.geometry,a.R.geometry]);
 assert.deepEqual(a.calls.map(x=>x.m),[a.G.material,a.b.material,a.R.material]);
 assert(a.original.geometry===a.e1.source&&a.original.material===a.b.original);
 assert(!a.carrier.visible&&a.renderer.renderBufferDirect===a.direct);
});
test('when G has not returned, R list is wrong, or incoming pose is unsupported, preserve incumbent E1 without a second world',()=>{
 {
  const a=harness();assert.equal(a.run(()=>{a.one(a.original);a.one(a.R);}).state,'e1');assert(a.calls[0].m===a.e1.material);
  assert.equal(a.body(),1);
 }
 {
  const a=harness();[a.list.opaque[0],a.list.opaque[2]]=[a.list.opaque[2],a.list.opaque[0]];
  assert.equal(a.run().state,'e1');assert(a.calls[1].m===a.e1.material);assert.equal(a.body(),1);
 }
 {
  const a=harness();a.setPose(false);assert.equal(a.run().state,'e1');assert(a.calls[1].m===a.e1.material);
  assert.equal(a.body(),1);assert(!a.carrier.visible);
 }
});
test('after-draw loss reports a hold, culling does not draw, and out-of-scope or foreign error never replays',()=>{
 {
  const a=harness();
  const result=a.run(()=>{a.one(a.G);a.one(a.original);a.setR(false);a.one(a.R);});
  assert.equal(result.state,'lost-after-draw');assert.equal(a.calls[1].m,a.b.material);
  assert.equal(a.calls[2].g,a.R.geometry);assert.equal(a.body(),1);
 }
 {
  const a=harness();a.list.opaque.splice(1,1);
  assert.equal(a.run(()=>{a.one(a.G);a.one(a.R);}).state,'culled');
  assert.equal(a.calls.length,2);
 }
 {
  const a=harness();a.setGood(false);assert.equal(a.run(),undefined);assert.equal(a.body(),0);assert(!a.carrier.visible);
 }
 {
  const a=harness();const Foreign=Error('native frame failure');
  assert.throws(()=>a.run(()=>{a.one(a.G);throw Foreign;}),p=>p===Foreign);
  assert.equal(a.body(),1);assert(a.renderer.renderBufferDirect===a.direct);assert(!a.carrier.visible);
 }
 {
  const a=harness(),foreign=()=>{};
  const result=a.run(()=>{a.renderer.renderBufferDirect=foreign;});
  assert.deepEqual(result,{restored:false,state:'lost-after-draw'});
  assert.equal(a.renderer.renderBufferDirect,foreign);assert(!a.carrier.visible);assert.equal(a.body(),1);
 }
});
test('the moving-flight window lip protects edge coverage, while all cavity geometry stays the same',()=>{
 assert.equal(BLOCK.physicalOpenings,20);
 assert.equal(BLOCK.totalCount-BLOCK.oldCount,1200);
 assert.equal(BLOCK.opened,58800);
 const rule='if(all(lessThan(s,-max(1.25*fw,vec2(.002)))))discard;';
 assert.equal(BLOCK.fHeader.split(rule).length,2);
 assert(!BLOCK.fHeader.includes('all(lessThan(s,vec2(0.)))'));
 assert(!/peiWitnessColor|kblWord|kblArm/.test(BLOCK.fHeader+BLOCK.fBody));
 assert.deepEqual(BLOCK.snapshots.linked.beauty.vertex,{bytes:6183,sha:'5b2da73f438d8fffe1d7393faab889347ae91840d2cb5890128ab15b5cd5291f'});
 assert.notEqual(BLOCK.snapshots.linked.beauty.fragment.sha,'f6f55cc51865db4ba71b1db85a1f83a5536ccafdc0bea5ffc7c7ed5a4284f917');
});
