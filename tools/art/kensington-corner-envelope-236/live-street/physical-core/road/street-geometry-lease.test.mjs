import {test} from 'node:test';
import {equal,ok} from 'node:assert/strict';
import {BufferGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Scene} from 'three';
import {stageGeometryPair} from './street-geometry-lease.ts';
const make=()=>{
 const a=new Scene(),parent=new Group(),gparent=new Group(),c=new PerspectiveCamera();
 const base=new Mesh(new BufferGeometry(),new MeshBasicMaterial()),ground=new Mesh(new BufferGeometry(),new MeshBasicMaterial());
 a.add(parent,gparent);parent.add(base);gparent.add(ground);
 base.position.x=-32500;ground.position.x=-33511.66958390932;a.updateMatrixWorld();
 const rGeo=base.geometry,gGeo=ground.geometry;
 let disposedRoad=0,disposedGround=0,captures=[];const gl={isContextLost:()=>false};
 const r={getContext:()=>gl,getRenderTarget:()=>null,getScissorTest:()=>false,shadowMap:{enabled:false},xr:{isPresenting:false}};
 const roadParts={retained:new BufferGeometry(),neutral:new BufferGeometry(),physical:new BufferGeometry(),still:()=>!disposedRoad,dispose:()=>disposedRoad++};
 const groundParts={neutral:new BufferGeometry(),seated:new BufferGeometry(),still:()=>!disposedGround,dispose:()=>disposedGround++};
 const subject={road:{mesh:base,resident:()=>base.geometry===rGeo},ground:{mesh:ground,resident:()=>ground.geometry===gGeo},
  roadParts,groundParts,camera:c,scene:a,renderer:r,held:()=>true,positive:()=>false};
 const sample=(omit=false)=>{
  const x=parent.children.filter(q=>q.visible);captures.push([x.length,base.geometry,ground.geometry,x[1]?.geometry]);
  a.updateMatrixWorld(true);
  for(const n of [...x,ground])if(!omit||n===base||n===ground)n.onAfterRender(r,a,c,n.geometry,n.material,null);
 };
 return {subject,parent,base,ground,rGeo,gGeo,roadParts,groundParts,sample,captures,resources:()=>[disposedRoad,disposedGround]};
};
test('neutral or signed positive always replaces both owned shapes; original exactly restored',()=>{
 const d=make();d.subject.positive=()=>true;const q=stageGeometryPair(d.subject);ok(q);
 equal(q.draw('recut-neutral',d.sample),true);equal(q.draw('seated',d.sample),true);
 equal(d.captures[0][1],d.roadParts.retained);equal(d.captures[0][2],d.groundParts.neutral);
 equal(d.captures[1][3],d.roadParts.physical);equal(d.captures[1][2],d.groundParts.seated);
 equal(d.base.geometry,d.rGeo);equal(d.ground.geometry,d.gGeo);equal(d.parent.children.length,1);q.close();
 equal(d.resources().join(),'1,1');
});
test('no authority or missing road patch draws a restored scene, never ground in isolation',()=>{
 const d=make();const q=stageGeometryPair(d.subject);ok(q);
 equal(q.draw('seated',d.sample),false);equal(d.captures.length,1);equal(d.captures[0][1],d.rGeo);
 const e=make();const t=stageGeometryPair(e.subject);ok(t);
 equal(t.draw('recut-neutral',()=>e.sample(true)),false);
 equal(e.captures.length,2);equal(e.captures[1][2],e.gGeo);
 equal(e.ground.geometry,e.gGeo);equal(e.resources().join(),'1,1');
});
