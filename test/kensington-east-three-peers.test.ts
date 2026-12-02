import assert from 'node:assert/strict';
import { test } from 'node:test';
import {Scene,PerspectiveCamera,Object3D,Mesh,BufferGeometry,BufferAttribute,MeshBasicMaterial,MeshStandardMaterial,ShaderMaterial} from 'three';
import { exactEastRows } from '../src/render/kensington-east-buildings/sorted-east.ts';
const yes=()=>true;
function fixture(){
 const s=new Scene(),c=new PerspectiveCamera(),p=new Object3D();s.add(p);
 function geometry(n,e){const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(n*3),3));if(e)g.setIndex(new BufferAttribute(new Uint16Array(e),1));return g;}
 const G=new Mesh(geometry(12769,75264),new ShaderMaterial()),Q=new Mesh(geometry(28686),new ShaderMaterial()),R=new Mesh(geometry(9258),new MeshStandardMaterial());
 s.add(G,Q);p.add(R);
 const qGeometry=geometry(29334),carrier=new Mesh(qGeometry,new MeshBasicMaterial({visible:false}));
 s.add(carrier);carrier.visible=false;carrier.frustumCulled=false;
 const offers=[G,Q,R].map((owner,i)=>({role:['G','Q','R'][i],owner,parent:owner.parent,source:owner.geometry,original:owner.material,
  geometry:owner===Q?qGeometry:owner.geometry,material:owner.material.clone(),carrier:owner===Q?carrier:undefined,valid:yes,armed:yes}));
 const opaque=[G,Q,R].map(object=>({object,geometry:object.geometry,material:object.material,group:null}));
 const rows={opaque,transparent:[],transmissive:[]}, trace=[], info={render:{frame:0,calls:0}},gl={info,renderLists:{get:()=>rows},
  renderBufferDirect(c,s,g,m,o){trace.push([o,g,m]);info.render.calls++;}};
 const base=gl.renderBufferDirect, own=()=>base!==gl.renderBufferDirect;
 function body(list=[G,Q,R]){info.render.frame++;for(const o of list)gl.renderBufferDirect(c,s,o.geometry,o.material,o,null);}
 const seat=exactEastRows(gl,s,c);
 return {s,c,p,G,Q,R,carrier,offers,rows,trace,info,gl,base,own,body,seat};
}
test('draw actual G Q R replacements in original order through one descriptor',()=>{
 const x=fixture();
 const y=x.seat.paint(x.offers,yes,yes,()=>{assert.ok(x.carrier.visible);x.body();});
 assert.deepEqual(y,{state:{G:'lent',Q:'lent',R:'lent'},restored:true});
 assert.equal(x.info.render.frame,1);assert.equal(x.info.render.calls,3);
 assert.deepEqual(x.trace.map(e=>e[2]),x.offers.map(o=>o.material));
 assert.equal(x.carrier.visible,false);assert.equal(x.gl.renderBufferDirect,x.base);
});
test('Q fails without disabling independent ground and road, and former Q still renders stock',()=>{
 const x=fixture(),q=x.offers[1];let can=true;q.valid=()=>can;
 const y=x.seat.paint(x.offers,yes,yes,()=>{can=false;x.body();});
 assert.deepEqual(y.state,{G:'lent',Q:'original',R:'lent'});
 assert.equal(x.trace[1][2],x.Q.material);
});
test('G loss and Q culling are distinguished with intact ordinary R',()=>{
 const x=fixture();x.rows.opaque.splice(1,1);
 x.G.onBeforeRender=()=>{throw Error('never invoked by lender');};
 const y=x.seat.paint(x.offers,yes,yes,()=>x.body([x.G,x.R]));
 assert.deepEqual(y.state,{G:'original',Q:'culled',R:'lent'});
 assert.equal(x.trace[0][2],x.G.material);
});
test('duplicate owners and unexpected foreign descriptor never enter',()=>{
 const x=fixture();
 assert.equal(x.seat.paint([x.offers[0],x.offers[0]],yes,yes,x.body),undefined);
 x.gl.renderBufferDirect=()=>{};const foreign=x.gl.renderBufferDirect;
 assert.equal(x.seat.paint(x.offers,yes,yes,x.body),undefined);
 assert.equal(x.info.render.frame,0);assert.equal(x.gl.renderBufferDirect,foreign);
});
test('an entered error propagates once without touching foreign descriptor or leaving carrier',()=>{
 const x=fixture();const foreign=()=>{};let calls=0;
 assert.throws(()=>x.seat.paint(x.offers,yes,yes,()=>{calls++;x.gl.renderBufferDirect=foreign;throw Error('own error');}),/own error/);
 assert.equal(calls,1);assert.equal(x.gl.renderBufferDirect,foreign);assert.equal(x.carrier.visible,false);
});

function optionalMappedWalk(x){
 const g=new BufferGeometry();
 g.setAttribute('position',new BufferAttribute(new Float32Array(156*3),3));
 const m=new ShaderMaterial();
 const mesh=new Mesh(g,m);mesh.renderOrder=9400;mesh.visible=false;x.s.add(mesh);
 let live=true;
 return {row:{mesh,geometry:g,material:m,current:()=>live},stop:()=>{live=false;}};
}
const withWalkOrder=(x,u,list)=>{
 const {mesh:object}=u.row;
 x.rows.opaque.push({object,geometry:object.geometry,material:object.material,group:null});
 x.body(list??[x.G,x.Q,x.R,object]);
};
test('allows the mapped footpath only on one original render after both existing peers',()=>{
 const x=fixture(),u=optionalMappedWalk(x);
 const done=x.seat.paint(x.offers,yes,yes,()=>{
  assert.ok(u.row.mesh.visible);
  withWalkOrder(x,u);
 },u.row);
 assert.equal(done.walked,'painted');
 assert.deepEqual(done.state,{G:'lent',Q:'lent',R:'lent'});
 assert.equal(x.info.render.frame,1);assert.equal(x.info.render.calls,4);
 assert.equal(x.trace.at(-1)[2],u.row.material);assert.equal(u.row.mesh.visible,false);
});
test('skips only the extra footpath if real G or R is absent, stale or ordered later',()=>{
 for(const bad of ['no G','late R','stale material']){
  const x=fixture(),u=optionalMappedWalk(x),m=u.row.mesh;
  const list=bad==='no G'?[x.Q,x.R,m]:bad==='late R'?[x.G,x.Q,m,x.R]:[x.G,x.Q,x.R,m];
  if(bad==='no G')x.rows.opaque.shift();
  const done=x.seat.paint(x.offers,yes,yes,()=>{
   if(bad==='stale material')u.stop();
   withWalkOrder(x,u,list);
  },u.row);
  assert.equal(done.walked,'did-not-draw');
  assert.equal(u.row.mesh.visible,false);
  assert.equal(done.state.R,'lent');
  assert.equal(x.trace.find(t=>t[0]===x.R)[2],x.offers[2].material);
  assert.equal(x.trace.some(t=>t[0]===m),false);
 }
});
test('prevents replays and cleans the extra visibility when a foreign world throws',()=>{
 const x=fixture(),u=optionalMappedWalk(x);let count=0;
 const fail=()=>{count++;withWalkOrder(x,u);throw Error('original world failed');};
 assert.throws(()=>x.seat.paint(x.offers,yes,yes,fail,u.row),/original world failed/);
 assert.equal(count,1);assert.equal(x.trace.at(-1)[0],u.row.mesh);
 assert.equal(u.row.mesh.visible,false);assert.equal(x.gl.renderBufferDirect,x.base);
});
test('does not submit the mapped footpath if the opaque entry was ambiguous',()=>{
 const x=fixture(),u=optionalMappedWalk(x),object=u.row.mesh;
 const done=x.seat.paint(x.offers,yes,yes,()=>{
  x.rows.opaque.push({object,geometry:object.geometry,material:object.material,group:null});
  withWalkOrder(x,u);
 },u.row);
 assert.equal(done.walked,'did-not-draw');
 assert.equal(x.info.render.calls,3);assert.equal(done.state.Q,'lent');
});
