import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial,PerspectiveCamera,Scene} from 'three';
import {lendSortedParkingMaterial as lend} from '../src/render/summerside-apron31/sorted-material.ts';
function host(){
 const scene=new Scene(),cam=new PerspectiveCamera();
 const geometry=new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(23268*3),3));
 const original=new MeshBasicMaterial(),detail=original.clone();
 const mesh=new Mesh(geometry,original),other=new Mesh(geometry,original);
 scene.add(mesh,other);
 const row={object:mesh,geometry,material:original,group:null};
 const q={object:other,geometry,material:original,group:null};
 const list={opaque:[q,row],transmissive:[],transparent:[]};let sorted=0;
 const sort=()=>{sorted++;};list.sort=sort;
 const raw=()=>true;
 const r={renderBufferDirect:raw,renderLists:{get:()=>list},info:{render:{frame:4}}};
 const owner={mesh,geometry,original,detail};
 const go=(inside=()=>{})=>lend(r,scene,cam,owner,()=>true,()=>{
  const borrowedQ=()=>false;r.renderBufferDirect=borrowedQ;
  try{r.info.render.frame++;list.sort();assert.equal(r.renderBufferDirect,borrowedQ);inside();}
  finally{r.renderBufferDirect=raw;}
 });
 return {r,row,q,go,raw,list,sort,old:original,new:detail,geometry,count:()=>sorted};
}
test('borrow only K row and coexist with independent exact Q callback guard',()=>{
 const m=host();
 assert.equal(m.go(()=>{
  assert.equal(m.row.material,m.new);assert.equal(m.row.geometry,m.geometry);assert.equal(m.row.object.material,m.old);
  assert.equal(m.q.material,m.old);assert.equal(m.q.geometry,m.geometry);
 }),'one-sorted-slot');
 assert.equal(m.list.sort,m.sort);assert.equal(m.row.material,m.old);assert.equal(m.r.renderBufferDirect,m.raw);assert.equal(m.count(),1);
});
test('defers actual cull without inventing an owner or repaint',()=>{
 const m=host();m.list.opaque.pop();
 assert.equal(m.go(),'owner-culled');assert.equal(m.count(),1);
});
test('reject duplicate or mismatched sorted owner without changing any material',()=>{
 for(const fail of [m=>m.list.opaque.push({...m.row}),m=>m.row.group={},m=>m.list.transparent.push(m.row)]){
  const m=host();fail(m);assert.equal(m.go(()=>assert.equal(m.row.material,m.old)),'original');assert.equal(m.count(),1);
 }
});
test('real renderer error leaves restored K and never replays',()=>{
 const m=host();assert.throws(()=>m.go(()=>{throw Error('real render body');}),/real render body/);
 assert.equal(m.list.sort,m.sort);assert.equal(m.row.material,m.old);assert.equal(m.r.renderBufferDirect,m.raw);assert.equal(m.count(),1);
});
test('an unrelated benign edit is not silently overwritten in cleanup',()=>{
 const m=host(),foreign=()=>0;
 assert.equal(m.go(()=>{m.list.sort=foreign;}),'original');assert.equal(m.list.sort,foreign);assert.equal(m.row.material,m.old);assert.equal(m.count(),1);
});
