import {test}from 'node:test';
import assert from 'node:assert/strict';
import {BufferAttribute,BufferGeometry,MeshStandardMaterial,Mesh,PerspectiveCamera,Scene}from 'three';
import {lendHarbourviewSortedMaterial}from '../src/render/harbourview-wear/harbourview-sorted-material.ts';
function frame(){
 const scene=new Scene(),camera=new PerspectiveCamera(),geometry=new BufferGeometry();
 const a=new MeshStandardMaterial(),b=a.clone();
 geometry.setAttribute('position',new BufferAttribute(new Float32Array(5694*3),3));
 geometry.setAttribute('roadSurface',new BufferAttribute(new Int8Array(5694*2),2,true));
 const R=new Mesh(geometry,a),Q=new Mesh(new BufferGeometry(),a);
 scene.add(R,Q);
 const rowR={object:R,geometry,material:a,group:null},rowQ={object:Q,geometry:Q.geometry,material:a,group:null};
 const seen=[], list={opaque:[rowR,rowQ],transparent:[],transmissive:[],sort(){}};
 const renderer={info:{render:{frame:0}},renderLists:{get:()=>list},renderBufferDirect(camera,scene,g,m,o){seen.push([g,m,o]);}};
 const stamp=Object.getOwnPropertyDescriptor(renderer,'renderBufferDirect'), base=renderer.renderBufferDirect;
 const roofMaterial=a.clone(), states=[];
 const paint=(inside=true)=>{
  renderer.info.render.frame++;
  function fork(...v){
   if(v[4]===Q)v[3]=roofMaterial;
   return Reflect.apply(base,this,v);
  }
  if(inside)renderer.renderBufferDirect=fork;
  try{
    list.sort();states.push(renderer.renderBufferDirect===fork);
    for(const row of list.opaque)renderer.renderBufferDirect(camera,scene,row.geometry,row.material,row.object,null);
  }finally{Object.defineProperty(renderer,'renderBufferDirect',stamp);}
 };
 return {scene,camera,renderer,base,list,rowR,rowQ,seen,states,paint,roofMaterial,R,a,b,loan:()=>lendHarbourviewSortedMaterial(renderer,scene,camera,{mesh:R,geometry,original:a,detail:b},()=>true,paint)};
}
test('R uses one existing sorted material row while the incumbent Q exact descriptor lends independently',()=>{
 const f=frame();const originalSort=f.list.sort;
 assert.equal(f.loan(),'one-sorted-slot');assert.deepEqual(f.states,[true]);
 assert.deepEqual(f.seen,[ [f.R.geometry,f.b,f.R], [f.rowQ.geometry,f.roofMaterial,f.rowQ.object] ]);
 assert.equal(f.rowR.material,f.a);assert.equal(f.list.sort,originalSort);assert.equal(f.renderer.renderBufferDirect,f.base);
});
test('opaque order, invalid alpha, culling and foreign exception never contaminate protected Q',()=>{
 const f=frame();f.b.alphaToCoverage=true;
 assert.equal(f.loan(),'original');assert.equal(f.seen.at(-2)[1],f.a);assert.equal(f.seen.at(-1)[1],f.roofMaterial);
 f.b.alphaToCoverage=false;
 f.list.opaque.shift();assert.equal(f.loan(),'owner-culled');assert.equal(f.seen.at(-1)[1],f.roofMaterial);
 f.list.opaque.unshift(f.rowR);const original=f.list.sort;
 assert.throws(()=>lendHarbourviewSortedMaterial(f.renderer,f.scene,f.camera,{mesh:f.R,geometry:f.R.geometry,original:f.a,detail:f.b},()=>true,()=>{
  f.renderer.info.render.frame++;f.list.sort();assert.equal(f.rowR.material,f.b);throw Error('native body throws');
 }),/native body throws/);
 assert.equal(f.rowR.material,f.a);assert.equal(f.list.sort,original);assert.equal(f.renderer.renderBufferDirect,f.base);
});
