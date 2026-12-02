import assert from'node:assert/strict';
import {test}from'node:test';
import {BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial,PerspectiveCamera,Scene,ShaderMaterial}from'three';
import {paintConservedWestStreet}from'../src/render/kensington-west-street/conserved-composition.ts';
const yes=()=>true;
function harness(){
 const scene=new Scene(),cam=new PerspectiveCamera(),alloc=(n:number)=>new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(3*n),3));
 const g=new Mesh(alloc(12769).setIndex(new BufferAttribute(new Uint16Array(75264),1)),new ShaderMaterial());
 const q=new Mesh(alloc(28686),new ShaderMaterial()),r=new Mesh(alloc(9258),new ShaderMaterial());
 const newQ=alloc(29886),carrier=new Mesh(newQ,new MeshBasicMaterial({visible:false}));
 carrier.visible=false;carrier.frustumCulled=false;
 scene.add(q,g,r,carrier);
 const rows=[g,q,r].map(object=>({object,geometry:object.geometry,material:object.material,group:null}));
 const calls=[] as {o:Mesh,n:BufferGeometry,m:ShaderMaterial}[];
 const list={opaque:rows,transparent:[],transmissive:[]};
 const renderer={info:{render:{calls:0,frame:0}},renderLists:{get:()=>list},
  renderBufferDirect(c:unknown,s:unknown,n:BufferGeometry,m:ShaderMaterial,o:Mesh,group:unknown){
   calls.push({o,n,m});this.info.render.calls++;
  }};
 const original=renderer.renderBufferDirect;
 let bodies=0,room=true,roadReady=true,groundReady=true;
 const e1={role:'Q',owner:q,parent:scene,source:q.geometry,original:q.material,geometry:q.geometry,material:q.material.clone(),armed:yes,valid:yes};
 const block={...e1,carrier,geometry:newQ,material:q.material.clone(),armed:()=>!carrier.visible,pose:yes,
  peers:{G:{owner:g,exists:yes},R:{owner:r,exists:yes}}};
 const daylight={...e1,role:'G',owner:g,source:g.geometry,original:g.material,geometry:g.geometry,material:g.material.clone(),valid:()=>groundReady};
 const stripe={...e1,role:'R',owner:r,source:r.geometry,original:r.material,geometry:r.geometry,material:r.material.clone(),valid:()=>roadReady};
 const hit=(o:typeof g)=>renderer.renderBufferDirect(cam,scene,o.geometry,o.material,o,null);
 const ordinary=()=>{hit(g);hit(q);hit(r);};
 const run=(f=ordinary, options={G:daylight,R:stripe})=>paintConservedWestStreet(renderer as never,scene,cam,e1 as never,block as never,
  ()=>renderer.renderBufferDirect===original,()=>room,()=>{bodies++;renderer.info.render.frame++;f();},options as never);
 return {scene,cam,g,q,r,daylight,stripe,block,e1,renderer,original,rows,carrier,calls,run,hit,ordinary,count:()=>bodies,
  enableR:(b:boolean)=>roadReady=b, enableG:(b:boolean)=>groundReady=b, setRoom:(b:boolean)=>room=b};
}
test('G and R use only their two original rows while the one Q remains independent',()=>{
 const c=harness();assert.deepEqual(c.run(),{state:'block',restored:true,surfaces:{G:'replaced',R:'replaced'}});
 assert.equal(c.count(),1);
 assert.deepEqual(c.calls.map(x=>x.o),[c.g,c.q,c.r]);
 assert.deepEqual(c.calls.map(x=>x.n),[c.g.geometry,c.block.geometry,c.r.geometry]);
 assert.deepEqual(c.calls.map(x=>x.m),[c.daylight.material,c.block.material,c.stripe.material]);
 assert.equal(c.g.material,c.daylight.original);assert.equal(c.r.material,c.stripe.original);
 assert.equal(c.renderer.renderBufferDirect,c.original);assert(!c.carrier.visible);
});
test('a denied road stays original and cannot suppress the independent real G and Q',()=>{
 const c=harness();c.enableR(false);
 assert.deepEqual(c.run(),{state:'block',restored:true,surfaces:{G:'replaced',R:'stock'}});
 assert.deepEqual(c.calls.map(x=>x.m),[c.daylight.material,c.block.material,c.r.material]);
 assert.equal(c.count(),1);
});
test('unverified order never paints either distinct peer and preserves old E1',()=>{
 const c=harness();c.rows.reverse();
 assert.deepEqual(c.run(),{state:'e1',restored:true,surfaces:{G:'stock',R:'stock'}});
 assert.deepEqual(c.calls.map(x=>x.m),[c.g.material,c.e1.material,c.r.material]);
});
test('missing real Q return or repeated peer cannot falsely report success; no world replay',()=>{
 const c=harness();
 assert.deepEqual(c.run(()=>{c.hit(c.g);c.hit(c.r);}),{state:'original',restored:true,surfaces:{G:'lost-after-draw',R:'stock'}});
 assert(c.calls.length===2&&c.count()===1);
 const d=harness();
 const result=d.run(()=>{d.ordinary();d.hit(d.r);});
 assert.deepEqual(result,{state:'lost-after-draw',restored:true,surfaces:{G:'lost-after-draw',R:'lost-after-draw'}});
 assert.equal(d.count(),1);
});
test('after-render loss and exception never replay or leak contender material',()=>{
 const c=harness();
 assert.deepEqual(c.run(()=>{c.ordinary();c.enableG(false);}),{state:'block',restored:true,surfaces:{G:'lost-after-draw',R:'replaced'}});
 const d=harness();const err=Error('foreign failure');
 assert.throws(()=>d.run(()=>{d.hit(d.g);throw err;}),e=>e===err);
 assert.equal(d.renderer.renderBufferDirect,d.original);assert.equal(d.count(),1);assert(!d.carrier.visible);
});
