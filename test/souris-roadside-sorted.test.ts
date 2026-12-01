import assert from 'node:assert/strict';
import test from 'node:test';
import {BufferAttribute,BufferGeometry,Mesh,Scene,PerspectiveCamera,ShaderMaterial,MeshStandardMaterial,Texture} from 'three';
import type {WebGLRenderer} from 'three';
import {submitSourisGroundFrame} from '../src/render/souris-harbour-contact/submission.ts';
import {stillQueuedAfterRoad,submitJunctionMaterial} from '../src/render/souris-road-join/junction/sorted.ts';
import type {RoadRoofChoice} from '../src/render/souris-road-join/junction/native.types.ts';
import {submitRoadsideFrame} from '../src/render/souris-harbour-roadside/roadside-draw.ts';
import type {RoadsideExtension} from '../src/render/souris-harbour-roadside/index.ts';
import type {RoadsidePaint} from '../src/render/souris-harbour-roadside/roadside-frame.ts';
import {DepartureVariant} from '../src/render/souris-harbour-roadside/latched-variant.ts';
import {SourisHarbourSession} from '../src/render/souris-harbour/session.ts';

const shape=(count:number,index=0)=>{
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(count*3),3));
 if(index)g.setIndex(new BufferAttribute(new Uint16Array(index),1));return g;
};
type Fault='omit-ground'|'omit-road'|'no-op-G'|'no-op-R'|'real-G-lost'|'option-link-loss'|'dup-late-G'|'road-before-ground'|'extra-frame'|
 'bad-gpu-shape'|'unmount'|'throw-Q';
function bench(fault?:Fault){
 const qOld=shape(13953),qV5=shape(23877,23667),qFoundation=shape(22275,22065),q3=shape(24621,24411),g0=shape(12769,75264),
  r0=shape(8424),rj=shape(8427);
 const donor=new ShaderMaterial(),foundation=new ShaderMaterial(),incumbent=new ShaderMaterial(),candidate=new ShaderMaterial();
 const groundStock=new ShaderMaterial(),groundArt=new ShaderMaterial(),roadStock=new MeshStandardMaterial(),roadArt=new MeshStandardMaterial();
 const ground=new Mesh(g0,groundStock),road=new Mesh(r0,roadStock),q=new Mesh(qOld,donor);
 const scene=new Scene(),camera=new PerspectiveCamera(),flight={};
 scene.add(ground,road,q);
 const gain={value:0},groundGain={value:0},roadGain={value:0};
 let marker=true,groundActive=true,groundIssued=false,shapeLive=fault!=='unmount',worlds=0;
 const native:{mesh:Mesh;material:object;geometry:BufferGeometry;count:number;gain:number}[]=[];
 const ptr={frame:11,calls:0,triangles:0};let plan:any[]=[];
 const raw=function(_:unknown,__:unknown,g:BufferGeometry,m:object,mesh:Mesh,_group:null){
  const count=g.drawRange.count===Infinity?(g.index?.count??g.getAttribute('position').count):g.drawRange.count;
  if(mesh===q&&fault==='throw-Q')throw Error('foreign render error');
  if(!(mesh===ground&&fault==='no-op-G'||mesh===road&&fault==='no-op-R')){
   native.push({mesh,geometry:g,material:m,count,gain:mesh===q?gain.value:mesh===road?roadGain.value:groundGain.value});
   ptr.calls++;ptr.triangles+=count/3;
  }
 };
 const sim={renderBufferDirect:raw,info:{render:ptr},renderLists:{get(){return {opaque:plan,transparent:[],transmissive:[]};}}};
 const renderer=sim as unknown as WebGLRenderer,ctx={renderer,scene,camera};
 const option:RoadsideExtension={material:candidate,gain,paint:submitRoadsideFrame,linked:()=>marker,current:()=>marker&&shapeLive,
  submitting:(count=Infinity)=>q.geometry===q3&&q3.drawRange.count===count&&shapeLive,dispose(){},
  shape:{geometry:q3,above:qV5,foundation:qFoundation,fullDraw:24411,oldDraw:23667,roofDraw:22065,
   current:()=>shapeLive&&q3.drawRange.count===Infinity,supportedRange:n=>q3.drawRange.count===n,dispose(){}}};
 const peers={ground:{mesh:ground,geometry:g0},road:{mesh:road,geometry:rj}};
 const source={owner:{mesh:road,geometry:r0,material:roadStock,sourceRoad:'test',current:()=>road.geometry===r0},joined:rj};
 const paint=(rail?:RoadsidePaint)=>{
  const base=()=>q.geometry===q3&&q.material===donor;
  const roof:RoadRoofChoice={mesh:q,geometry:q3,prefix:qFoundation,scene,donor,branch:'above-grade',live:base};
  return submitJunctionMaterial(ctx,source,{material:roadArt,gain:roadGain,currentDraw:()=>road.geometry===rj,
    linked:()=>true,still:()=>true,roofPrefix:()=>true,dispose(){}},
   ()=>groundIssued&&stillQueuedAfterRoad(ctx,source,roof),()=>{
   try {
    road.geometry=rj;
    submitSourisGroundFrame({...ctx,mesh:ground,geometry:g0,stock:groundStock,art:groundArt,
      live:()=>groundActive&&(fault==='unmount'||base()),gain:b=>groundGain.value=b?1:0,
      submitted:()=>{groundIssued=true;},
      returned:rail?{before:()=>{assert.equal(groundGain.value,1);return rail.before('ground',{...ctx,flight,mesh:ground,geometry:g0,
        current:()=>groundActive&&groundIssued&&ground.geometry===g0});},disturb:()=>rail.disturb()}:undefined,
     },()=>{
      worlds++;ptr.frame+=fault==='extra-frame'?2:1;ptr.calls=ptr.triangles=0;
      const row=(m:Mesh)=>({object:m,geometry:m.geometry,material:m.material,group:null});
      const G=row(ground),R=row(road),B=row(q);
      plan=fault==='omit-ground'?[R,B]:fault==='omit-road'?[G,B]:fault==='dup-late-G'?[G,R,B,G]:
       fault==='road-before-ground'?[R,G,B]:[G,R,B];
      for(const p of plan){
       if(p===B&&fault==='real-G-lost')groundActive=false;
       if(p===B&&fault==='option-link-loss')marker=false;
       if(p===B&&fault==='bad-gpu-shape')shapeLive=false;
       sim.renderBufferDirect(camera,scene,p.geometry,p.material,p.object,p.group);
      }
     });
   }finally{road.geometry=r0;groundIssued=false;}
  },rail?{before:()=>{assert.equal(roadGain.value,1);return rail.before('road',{...ctx,flight,mesh:road,geometry:rj,
      current:()=>groundIssued&&road.geometry===rj});},disturb:()=>rail.disturb()}:undefined);
 };
 const start=()=>submitRoadsideFrame({...ctx,flight,mesh:q,donor,old:qOld,option,peers,root:()=>true,
     incumbent:{material:incumbent,current:()=>groundActive},foundation:{material:foundation,current:()=>true}},paint);
 const restore=(expected=1)=>{
  assert.equal(worlds,expected);assert.equal(sim.renderBufferDirect,raw);assert.equal(q.geometry,qOld);assert.equal(road.geometry,r0);
  assert.equal(q.material,donor);assert.equal(q3.drawRange.count,Infinity);
  assert.deepEqual([gain.value,roadGain.value,groundGain.value],[0,0,0]);
 };
 return {start,restore,native,q,road,ground,donor,foundation,incumbent,candidate,groundArt,roadArt};
}
test('one ordinary ground→road→Q render with exact returned coowners selects only original sorted enhanced Q',()=>{
 const o=bench();
 assert.equal(o.start(),'enhanced');o.restore();
 assert.deepEqual(o.native.map(x=>[x.mesh,x.material,x.count,x.gain]),[
  [o.ground,o.groundArt,75264,1],[o.road,o.roadArt,8427,1],[o.q,o.candidate,24411,1]]);
});
test('mere missing/no-op/reordered/repeated native receipt never activates optional and preserves signed V5',()=>{
 for(const c of ['omit-ground','omit-road','no-op-G','no-op-R','dup-late-G','road-before-ground','extra-frame'] as const){
  const o=bench(c);assert.equal(o.start(),'incumbent',c);o.restore();
  const q=o.native.filter(x=>x.mesh===o.q);assert.equal(q.length,1);
  assert.equal(q[0].material,o.incumbent);assert.equal(q[0].count,23667);assert.equal(q[0].gain,0);
 }
});
test('link-only loss retains V5; genuine old receiver eligibility loss preserves old E22065; invalid shape returns original 13953',()=>{
 for(const [mode,lane,key,draw] of [
  ['option-link-loss','incumbent','incumbent',23667],['real-G-lost','foundation','foundation',22065],
  ['bad-gpu-shape','ordinary','donor',13953],
 ] as const){
  const o=bench(mode);assert.equal(o.start(),lane,mode);o.restore();
  const a=o.native.filter(x=>x.mesh===o.q);assert.equal(a.length,1);assert.equal(a[0].count,draw);
  assert.equal(a[0].material,o[key]);assert.equal(a[0].gain,0);
 }
});
test('unmounted candidate leaves the existing world completely unpainted for the caller',()=>{
 const o=bench('unmount');
 assert.equal(o.start(),'unmounted');o.restore(0);
 assert.equal(o.native.length,0);
});
test('foreign render failure cannot be replayed and all outer and inner state unwinds',()=>{
 const o=bench('throw-Q');
 assert.throws(o.start,/foreign render error/);o.restore();
 assert.equal(o.native.filter(x=>x.mesh===o.q).length,0);
});
test('late, rejected and retired optional departures do not modify the original or latch into its later flight',async()=>{
 const rail=new DepartureVariant<{current:()=>boolean;dispose:()=>void}>();
 let started!:()=>void,resume!:()=>void,retired=0,live=true;
 const waiting=new Promise<void>(r=>started=r),done=new Promise<void>(r=>resume=r);
 const lease={current:()=>live,dispose:()=>{retired++;}};
 rail.prepare(()=>true,async signal=>{started();await done;assert(signal.aborted);return lease;});
 await waiting;rail.depart(true,()=>true,true);resume();await new Promise(r=>setTimeout(r,0));
 assert.equal(rail.use(()=>true),undefined);assert.equal(retired,1);
 rail.reset();rail.prepare(()=>true,async()=>lease);await new Promise(r=>setTimeout(r,0));
 rail.depart(true,()=>true,false);assert.equal(retired,2);assert.equal(rail.use(()=>true),undefined);
 rail.reset();rail.prepare(()=>true,async()=>lease);await new Promise(r=>setTimeout(r,0));
 rail.depart(true,()=>true,true);assert.equal(rail.use(()=>true),lease);
 live=false;assert.equal(rail.use(()=>true),undefined);
 rail.reset();assert.equal(retired,3);
});
test('a rejected pre-mount option unwinds before real incumbent contact and road ports and paints V5 exactly once',()=>{
 const old=shape(13953),foundation=shape(22275,22065),v5=shape(23877,23667),v3=shape(24621,24411);
 const donor=new ShaderMaterial(),roofGain={value:0},v5Gain={value:0};
 const source={capGain75:roofGain,capMap75:{value:new Texture()},srsWestLive:{value:1}};
 const roof=new ShaderMaterial({uniforms:source}),above=new ShaderMaterial({uniforms:{...source,srsV5CutPermit:v5Gain}});
 const q=new Mesh(old,donor),scene=new Scene(),camera=new PerspectiveCamera(),flight={};scene.add(q);
 const peers={ground:{mesh:new Mesh(),geometry:shape(3)},road:{mesh:new Mesh(),geometry:shape(3)}};
 const tape:{g:BufferGeometry;m:object;roof:number;relief:number}[]=[];
 const raw=(_c:unknown,_s:unknown,g:BufferGeometry,m:object)=>tape.push({g,m,roof:roofGain.value,relief:v5Gain.value});
 const r={renderBufferDirect:raw};
 let disposed=0,retired=0,worlds=0;
 const option={paint:submitRoadsideFrame,shape:{geometry:v3,above:v5,foundation,current:()=>false}};
 const lease={old,geometry:foundation,donor,material:donor,current:()=>true,submitting:()=>q.geometry===foundation};
 const stockV5={geometry:v5,material:above,gain:v5Gain,current:()=>true,submitting:()=>q.geometry===v5,dispose(){disposed++;}};
 const s=new SourisHarbourSession<typeof flight>();
 Object.assign(s,{active:{flight,owner:{mesh:q,scene,current:()=>true},lease,linked:()=>true,renderer:r,camera,
  roof:{seat:{material:roof,gain:roofGain},linked:()=>true},aboveGrade:stockV5,
  roadside:{use:()=>option,retire(actual:unknown){assert.equal(actual,option);retired++;}}}});
 s.draw(flight,()=>true,rail=>{
  worlds++;assert.equal(rail,undefined);
  assert.ok(s.contactRoofDuringDraw);
  assert.equal(s.junctionRoofDuringDraw?.geometry,v5);
  Reflect.apply(r.renderBufferDirect,r,[camera,scene,q.geometry,donor,q,null]);
 },()=>true,()=>peers);
 assert.deepEqual(tape,[{g:v5,m:above,roof:1,relief:1}]);assert.equal(worlds,1);
 assert.equal(retired,1);assert.equal(disposed,0);assert.equal(q.geometry,old);
 assert.equal(r.renderBufferDirect,raw);assert.equal(s.junctionRoofDuringDraw,undefined);
 assert.deepEqual([roofGain.value,v5Gain.value],[0,0]);
});
