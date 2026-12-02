import{test}from'node:test';import assert from'node:assert/strict';
import{Group,Scene,PerspectiveCamera,Mesh,BufferGeometry,MeshBasicMaterial,MeshStandardMaterial}from'three';
import{captureDualMaplePaint as init}from'../src/render/maple-lane/road-finish/dual-maple-draw.ts';
function cell(){
 const s=new Scene(),cam=new PerspectiveCamera(),rRoot=new Group(),gQ=new BufferGeometry(),gR=new BufferGeometry(),
 mQ=new MeshBasicMaterial(),mR=new MeshStandardMaterial({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,alphaToCoverage:true}),
 q=new Mesh(gQ,mQ),rObj=new Mesh(gR,mR),qB=new BufferGeometry(),pQ=mQ.clone(),pR=mR.clone(),
 carrier=new Mesh(qB,new MeshBasicMaterial({visible:false}));
 carrier.visible=false;carrier.frustumCulled=false;s.add(q,carrier,rRoot);rRoot.add(rObj);
 const rows=[q,rObj].map(object=>({object,material:object.material,geometry:object.geometry,group:null}));
 const all={opaque:rows,transparent:[],transmissive:[]},record=[];
 const r={info:{render:{frame:0,calls:0}},renderLists:{get:()=>all},renderBufferDirect(...a){record.push(a);this.info.render.calls++;}};
 const a=init(r,s,cam),ok=()=>true;
 const Q={role:'Q',owner:q,parent:s,source:gQ,original:mQ,geometry:qB,material:pQ,carrier,valid:ok,armed:ok},
 R={role:'R',owner:rObj,parent:rRoot,source:gR,original:mR,geometry:gR,material:pR,valid:ok,armed:ok,needsQ:true};
 const paint=(order=[q,rObj])=>{r.info.render.frame++;for(const x of order)r.renderBufferDirect(cam,s,x.geometry,x.material,x,null);};
 return {a,r,s,record,carrier,rows,Q,R,q,rObj,paint,ok,all};
}
test('one common wrapper can change Q then R without replacing either sorted row, stock mesh or descriptor',()=>{
 const w=cell(),base=w.r.renderBufferDirect,rs=w.a.draw([w.Q,w.R],w.ok,w.paint);
 assert.deepEqual(rs,{roles:{Q:'lent',R:'lent'},restored:true});
 assert.deepEqual(w.record.map(a=>a.slice(2,5)),[[w.Q.geometry,w.Q.material,w.q],[w.R.source,w.R.material,w.rObj]]);
 assert.equal(w.r.renderBufferDirect,base);assert(!w.carrier.visible);
 assert.equal(w.q.geometry,w.Q.source);assert.equal(w.rObj.material,w.R.original);assert.equal(w.rows[0].material,w.Q.original);
});
test('road cannot claim protected Q if that row is absent, late or refused; neither world nor any row is replayed',()=>{
 const w=cell();
 assert.equal(w.a.draw([w.Q,w.R],w.ok,()=>w.paint([w.rObj,w.q])).roles.R,'original');
 assert.equal(w.a.draw([w.Q,w.R],w.ok,()=>w.paint([w.rObj])).roles.R,'original');
 assert.equal(w.a.draw([{...w.Q,armed:()=>false},w.R],w.ok,w.paint).roles.R,'original');
 assert.equal(w.record.length,5);
});
test('a failed R offer cannot disable the current published Q paint',()=>{
 const w=cell(),x=w.a.draw([w.Q,{...w.R,valid:()=>false}],w.ok,w.paint);
 assert.deepEqual(x.roles,{Q:'lent',R:'original'});assert(x.restored);
 assert.equal(w.record[0][2],w.Q.geometry);assert.equal(w.record[1][3],w.R.original);
});
test('a host throw is preserved and both roles unwind, untouched by a false second paint',()=>{
 const w=cell(),base=w.r.renderBufferDirect,e=new Error('real renderer');
 assert.throws(()=>w.a.draw([w.Q,w.R],w.ok,()=>{w.paint();throw e;}),x=>x===e);
 assert.equal(w.r.renderBufferDirect,base);assert.equal(w.record.length,2);assert(!w.carrier.visible);
});
