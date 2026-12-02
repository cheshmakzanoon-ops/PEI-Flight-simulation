import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Mesh,MeshBasicMaterial,PerspectiveCamera,Scene,ShaderMaterial}from'three';
import {makePostSide4Draw} from '../src/render/souris-west-art/post-side4-draw.ts';
function setup({wants=true,nativeReady=true,elect=true,fail=false}={}){
 const scene=new Scene(),c=new PerspectiveCamera(),ds=[];
 const stock=new ShaderMaterial(),old=new ShaderMaterial(),core=new ShaderMaterial(),art=new ShaderMaterial();
 const source=new BufferGeometry(),bodyOld=new BufferGeometry(),recess=new BufferGeometry(),owner=new Mesh(source,stock);
 const carrier=(g)=>{const m=new Mesh(g,new MeshBasicMaterial({visible:false}));m.visible=false;m.frustumCulled=false;scene.add(m);return m;};
 const primary=carrier(bodyOld),extra=carrier(recess);
 scene.add(owner);
 const r={info:{render:{frame:0,calls:0}},renderLists:{get:()=>({opaque:[{object:owner,geometry:source,material:stock,group:null}],transparent:[],transmissive:[]})}};
 const fault=Error('native sorted draw threw');
 const base=function(...a){ds.push(a);if(fail&&a[3]===art)throw fault;r.info.render.calls++;};
 Object.defineProperty(r,'renderBufferDirect',{value:base,writable:true,enumerable:false,configurable:true});
 const expected=Object.getOwnPropertyDescriptor(r,'renderBufferDirect');
 const b={source,art:bodyOld,material:core,carrier:primary,current:()=>true};
 let retired=0,checks=0,frames=0;
 const option={old:bodyOld,incumbent:old,geometry:recess,material:art,carrier:extra,current:()=>true,nativeAtOwnedRow:()=>{checks++;return nativeReady;}};
 const x=makePostSide4Draw({renderer:r,scene,camera:c,owner,sourceMaterial:stock,branch:()=>b,permit:()=>true,
  chooseMaterial:()=>elect?old:undefined,chooseReturn:()=>wants&&!retired?option:undefined,retireReturn:()=>{retired++;}});
 const body=()=>{
  frames++;r.info.render.frame++;
  r.renderBufferDirect(c,scene,source,stock,owner,null);
 };
 return {cr:()=>x.paint(body),r,owner,stock,core,old,art,source,recess,bodyOld,ds,primary,extra,expected,fault,
  retired:()=>retired,checks:()=>checks,frames:()=>frames};
}
test('clean alternate borrows the exact original draw and restores both invisible carriers',()=>{
 const x=setup();assert.equal(x.cr(),'authored');
 assert.equal(x.frames(),1);assert.equal(x.ds.length,1);assert.equal(x.ds[0][2],x.recess);assert.equal(x.ds[0][3],x.art);
 assert.equal(x.ds[0][4],x.owner);assert.equal(x.checks(),1);assert.equal(x.retired(),0);
 assert.ok(!x.primary.visible&&!x.extra.visible);assert.deepEqual(Object.getOwnPropertyDescriptor(x.r,'renderBufferDirect'),x.expected);
});
test('early missing or different incumbent preserves exact Cover/sash and material',()=>{
 const a=setup({wants:false});assert.equal(a.cr(),'authored');assert.equal(a.ds[0][3],a.old);assert.equal(a.checks(),0);
 const b=setup({elect:false});assert.equal(b.cr(),'authored');assert.equal(b.ds[0][3],b.core);assert.equal(b.checks(),0);
});
test('invalid native alternate falls back in Q once, retiring only optional recesses',()=>{
 const s=setup({nativeReady:false});assert.equal(s.cr(),'authored');
 assert.equal(s.ds.length,1);assert.equal(s.ds[0][3],s.old);assert.equal(s.retired(),1);assert.equal(s.checks(),1);
 assert.equal(s.cr(),'authored');assert.equal(s.ds.length,2);assert.equal(s.ds[1][3],s.old);assert.equal(s.retired(),1);
});
test('real draw throw propagates, no replay and exact cleanup before future Cover',()=>{
 const s=setup({fail:true});assert.throws(s.cr,e=>e===s.fault);assert.equal(s.frames(),1);assert.equal(s.ds.length,1);
 assert.ok(!s.extra.visible&&!s.primary.visible);assert.deepEqual(Object.getOwnPropertyDescriptor(s.r,'renderBufferDirect'),s.expected);
 assert.equal(s.retired(),1);assert.equal(s.cr(),'authored');assert.equal(s.ds[1][3],s.old);
});
