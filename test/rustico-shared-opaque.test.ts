import assert from 'node:assert/strict';
import {test}from'node:test';
import {BufferGeometry,BufferAttribute,Mesh,MeshStandardMaterial,PerspectiveCamera,Scene,ShaderMaterial}from'three';
import {lendOriginalOpaqueRows as loan,capturePristineOpaqueSort as pristine}from'../src/render/rustico-timber-finish/shared-post-sort-loan.ts';
function fixture(){
 const scene=new Scene(),camera=new PerspectiveCamera(),roles=['R','Q'],f={body:0,seen:[],sorts:0},stamp=[];
 const offers=roles.map((role,i)=>{
  const geometry=new BufferGeometry();geometry.setAttribute('position',new BufferAttribute(new Float32Array(42),3));
  const stock=i?new ShaderMaterial():new MeshStandardMaterial(),paint=stock.clone(),mesh=new Mesh(geometry,stock);
  scene.add(mesh);stamp.push({object:mesh,geometry,material:stock,group:null});
  return {role,mesh,geometry,stock,paint,readOnlyProof:()=>true};
 });
 const bare=new Mesh(new BufferGeometry(),new MeshStandardMaterial());scene.add(bare);
 stamp.push({object:bare,geometry:bare.geometry,material:bare.material,group:null});
 const opaque=[...stamp],room={opaque,transmissive:[],transparent:[],sort(){f.sorts++;opaque.reverse();}};
 const renderer={renderBufferDirect(){},info:{render:{frame:0}},renderLists:{get:()=>room}};
 const initial=Object.getOwnPropertyDescriptor(room,'sort');
 const cap=pristine(renderer,scene),go=type=>loan(renderer,scene,camera,offers,type,take,cap);
 function take(){f.body++;renderer.info.render.frame++;room.sort();f.seen=opaque.map(x=>x.material);}
 return {f,offers,room,scene,camera,renderer,initial,go,take,stamp,cap};
}
test('exact one ordinary paint and one existing sort, followed by exact row+descriptor restore',()=>{
 const t=fixture();const [r,q]=t.offers;assert.deepEqual(t.go('all-required'),{state:'loaned',roles:['R','Q'],details:{R:'lent',Q:'lent'}});
 assert.equal(t.f.body,1);assert.equal(t.f.sorts,1);
 assert.deepEqual(t.f.seen,[t.stamp[2].material,q.paint,r.paint]);
 assert.equal(t.stamp[0].material,r.stock);assert.equal(t.stamp[1].material,q.stock);
 assert.deepEqual(Object.getOwnPropertyDescriptor(t.room,'sort'),t.initial);
 assert.equal(r.mesh.material,r.stock);assert.equal(q.mesh.material,q.stock);
});
test('independent default R retains its old sorted material when Q is culled',()=>{
 const t=fixture();t.room.opaque.splice(1,1);
 assert.deepEqual(t.go('independent'),{state:'loaned',roles:['R'],details:{R:'lent',Q:'culled'}});
 assert.equal(t.f.body,1);assert.deepEqual(t.f.seen,[t.stamp[2].material,t.offers[0].paint]);
});
test('atomic both-required never changes a partial row if Q is absent',()=>{
 const t=fixture();t.room.opaque.splice(1,1);
 assert.deepEqual(t.go('all-required'),{state:'original',roles:[],details:{R:'refused',Q:'culled'}});
 assert(!t.f.seen.includes(t.offers[0].paint));assert.equal(t.f.body,1);
});
test('reject mixed material coverage or a translucent/counterfeit row',()=>{
 const t=fixture();t.offers[1].paint.polygonOffset=true;
 assert.equal(t.go('all-required').state,'original');assert.equal(t.f.body,1);
 const u=fixture();u.room.transparent.push(u.stamp[1]);
 assert.equal(u.go('all-required').state,'original');assert.equal(u.f.body,1);
});
test('exact world draw throw is seen once and no installed row material escapes',()=>{
 const t=fixture();assert.throws(()=>loan(t.renderer,t.scene,t.camera,t.offers,'all-required',()=>{
  t.take();throw Error('real painter failed');
 },t.cap),/real painter failed/);
 assert.equal(t.f.body,1);assert.deepEqual(Object.getOwnPropertyDescriptor(t.room,'sort'),t.initial);
 assert.equal(t.stamp[0].material,t.offers[0].stock);assert.equal(t.stamp[1].material,t.offers[1].stock);
});
test('foreign different material is not erased in a descriptor drift',()=>{
 const t=fixture(),foreign=new ShaderMaterial();
 const q=loan(t.renderer,t.scene,t.camera,t.offers,'all-required',()=>{
  t.take();t.stamp[1].material=foreign;
 },t.cap);
 assert.equal(q.state,'lost');assert.equal(t.stamp[1].material,foreign);assert.equal(t.f.body,1);
});

test('unexpected global transmissive pass cannot reuse substituted opaque rows',()=>{
 const t=fixture();t.room.transmissive.push(t.stamp[2]);
 assert.equal(t.go('independent').state,'original');assert.equal(t.f.body,1);
});
test('foreign restoration before cleanup is not treated as owned or lent',()=>{
 const t=fixture();const r=loan(t.renderer,t.scene,t.camera,t.offers,'all-required',()=>{
  t.take();t.stamp[1].material=t.offers[1].stock;
 },t.cap);
 assert.equal(r.state,'lost');assert.equal(r.details.Q,'lost-after-loan');
});
test('frozen row/sort during foreign body error cannot mask the original exception or replay',()=>{
 const t=fixture(),first=Error('original real foreign error');
 try{loan(t.renderer,t.scene,t.camera,t.offers,'all-required',()=>{
  t.take(); Object.freeze(t.stamp[0]);Object.freeze(t.room);throw first;
 },t.cap);assert.fail();}
 catch(e){assert.equal(e,first);}
 assert.equal(t.f.body,1);
});
test('foreign sort installed before entry is not borrowed',()=>{
 const t=fixture();const stranger=function(){t.f.sorts++;};t.room.sort=stranger;
 assert.equal(t.go('all-required').state,'original');assert.equal(t.room.sort,stranger);assert.equal(t.f.body,1);
});
test('Q never lends alone; archived R stays live when the optional façade row refuses',()=>{
 const t=fixture();t.room.opaque.splice(0,1);
 assert.deepEqual(t.go('r-required-for-q'),{state:'original',roles:[],details:{R:'culled',Q:'refused'}});
 assert(!t.f.seen.includes(t.offers[1].paint));assert.equal(t.f.body,1);
 const u=fixture();u.room.transparent.push(u.stamp[1]);
 assert.deepEqual(u.go('r-required-for-q'),{state:'loaned',roles:['R'],details:{R:'lent',Q:'refused'}});
 assert(u.f.seen.includes(u.offers[0].paint));assert(!u.f.seen.includes(u.offers[1].paint));assert.equal(u.f.body,1);
});
