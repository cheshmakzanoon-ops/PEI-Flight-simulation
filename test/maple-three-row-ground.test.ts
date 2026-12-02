import {test} from'node:test';import assert from'node:assert/strict';
import{Group,Scene,PerspectiveCamera,Mesh,BufferGeometry,BufferAttribute,MeshBasicMaterial,MeshStandardMaterial,ShaderMaterial}from'three';
import{captureSharedMaplePaint}from'../src/render/maple-lane/ground-light/shared-maple-paint.ts';
function fixture(){
 const scene=new Scene(),camera=new PerspectiveCamera(),parent=new Group(),g=new BufferGeometry(),q=new BufferGeometry(),r=new BufferGeometry();
 const groundMat=new ShaderMaterial(),buildingMat=new MeshBasicMaterial(),roadMat=new MeshStandardMaterial();
 g.setIndex(new BufferAttribute(new Uint16Array(75264),1,false));
 const Gm=new Mesh(g,groundMat),Qm=new Mesh(q,buildingMat),Rm=new Mesh(r,roadMat),extra=new BufferGeometry();
 const carry=new Mesh(extra,new MeshBasicMaterial({visible:false}));carry.visible=false;carry.frustumCulled=false;
 scene.add(Gm,Qm,parent,carry);parent.add(Rm);
 const opaque=[Gm,Qm,Rm].map(object=>({object,geometry:object.geometry,material:object.material,group:null}));
 const output=[],renderer={info:{render:{frame:0,calls:0}},renderLists:{get:()=>({opaque,transparent:[],transmissive:[]})},
  renderBufferDirect(...a){output.push(a);this.info.render.calls++;}};
 const T=captureSharedMaplePaint(renderer,scene,camera),yes=()=>true;
 const offers=[{role:'G',owner:Gm,parent:scene,source:g,original:groundMat,geometry:g,material:groundMat.clone(),valid:yes,armed:yes},
  {role:'Q',owner:Qm,parent:scene,source:q,original:buildingMat,geometry:extra,material:buildingMat.clone(),carrier:carry,valid:yes,armed:yes},
  {role:'R',owner:Rm,parent,source:r,original:roadMat,geometry:r,material:roadMat.clone(),valid:yes,armed:yes,needsQ:true}];
 const paint=(order=[Gm,Qm,Rm])=>{renderer.info.render.frame++;for(const x of order)renderer.renderBufferDirect(camera,scene,x.geometry,x.material,x,null);};
 return {T,renderer,yes,paint,offers,meshes:[Gm,Qm,Rm],carry,output};
}
test('one body, one indexed geometry, and real G-Q-R lends',()=>{
 const f=fixture(),original=f.renderer.renderBufferDirect;
 assert.deepEqual(f.T.draw(f.offers,f.yes,f.paint),{restored:true,roles:{G:'lent',Q:'lent',R:'lent'}});
 assert.deepEqual(f.output.map(v=>v[3]),f.offers.map(v=>v.material));
 assert.equal(f.output[0][2],f.offers[0].source);
 assert.equal(f.renderer.renderBufferDirect,original);
 assert(!f.carry.visible);
});
test('no G art on different index, after Q, without published Q, or with its own live guard refusal',()=>{
 const a=fixture();let row=a.offers[0];row.geometry=new BufferGeometry();
 assert.deepEqual(a.T.draw(a.offers,a.yes,a.paint).roles,{G:'original',Q:'lent',R:'lent'});
 const b=fixture();
 assert.deepEqual(b.T.draw(b.offers,b.yes,()=>b.paint([b.meshes[1],b.meshes[0],b.meshes[2]])).roles,{G:'original',Q:'lent',R:'lent'});
 const c=fixture();
 assert.deepEqual(c.T.draw([c.offers[0],c.offers[2]],c.yes,c.paint).roles,{G:'original',Q:'original',R:'original'});
 const d=fixture();d.offers[0].valid=()=>false;
 assert.deepEqual(d.T.draw(d.offers,d.yes,d.paint).roles,{G:'original',Q:'lent',R:'lent'});
});
test('binding data stays unmutated and renderer errors never replay',()=>{
 const a=fixture(),e=Error('native throw'),orig=a.renderer.renderBufferDirect;
 assert.throws(()=>a.T.draw(a.offers,a.yes,()=>{a.paint();throw e}),x=>x===e);
 assert.equal(a.output.length,3);assert(!a.carry.visible);assert.equal(a.renderer.renderBufferDirect,orig);
});

test('G never borrows before missing, failed, shuffled, or non-opaque flight peers',()=>{
 const a=fixture();a.offers[2].valid=()=>false;
 assert.deepEqual(a.T.draw(a.offers,a.yes,a.paint).roles,{G:'original',Q:'lent',R:'original'});
 const b=fixture();
 assert.deepEqual(b.T.draw(b.offers.slice(0,2),b.yes,b.paint).roles,{G:'original',Q:'lent',R:'original'});
 const c=fixture(),stock=c.renderer.renderLists.get(),pair=stock.opaque.splice(1,2);
 stock.opaque.push(pair[1],pair[0]);
 assert.deepEqual(c.T.draw(c.offers,c.yes,()=>c.paint([c.meshes[0],c.meshes[2],c.meshes[1]])).roles,{G:'original',Q:'lent',R:'original'});
 const d=fixture(),dstock=d.renderer.renderLists.get(),dd=dstock.opaque.pop();
 if(!dd)throw Error('fixture');
 (dstock.transparent as unknown[]).push(dd);
 assert.deepEqual(d.T.draw(d.offers,d.yes,d.paint).roles,{G:'original',Q:'lent',R:'original'});
});

test('a prepared hidden Q carrier can be visible for its native upload without defeating G',()=>{
 const f=fixture(),q=f.offers[1];let arm=0,live=0;
 q.armed=()=>{arm++;return !f.carry.visible;};
 q.valid=()=>{live++;return q.carrier===f.carry;};
 assert.deepEqual(f.T.draw(f.offers,f.yes,()=>{
  assert(f.carry.visible);f.paint();
 }).roles,{G:'lent',Q:'lent',R:'lent'});
 assert.equal(arm,1);assert(live>=3);assert(!f.carry.visible);
 const s=fixture(),second=s.offers[1];
 second.armed=()=>false;
 assert.deepEqual(s.T.draw(s.offers,s.yes,s.paint).roles,{G:'original',Q:'original',R:'original'});
});
