import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, ShaderMaterial } from 'three';
import { makePostSide4Draw } from '../src/render/souris-west-art/post-side4-draw.ts';
import { makeSealOnlyOption } from '../src/render/souris-west-art/seal-only-option.ts';

function rig() {
 const scene=new Scene(), camera=new PerspectiveCamera();
 const source=new BufferGeometry(),art=new BufferGeometry(),oldMat=new ShaderMaterial(),baseline=new ShaderMaterial(),enriched=new ShaderMaterial();
 const owner=new Mesh(source,oldMat), carrier=new Mesh(art,new MeshBasicMaterial({visible:false}));
 scene.add(owner,carrier);carrier.visible=false;carrier.frustumCulled=false;
 const list={opaque:[{object:owner,material:oldMat,geometry:source,group:null}],transparent:[],transmissive:[]};
 const elected=makeSealOnlyOption();
 let baseLive=true,coverLive=true,retired=0,throwOnCleanup=false;
 const p={source,art,material:baseline,carrier,current:()=>baseLive};
 const option={eligible:()=>coverLive,release(){retired++;if(throwOnCleanup)throw Error('injected external cleanup');}};
 const draws=[];
 const renderer={info:{render:{calls:0,frame:0}},renderLists:{get:()=>list},
  renderBufferDirect(_camera,_scene,geometry,material,o,_group){
   renderer.info.render.calls++;draws.push({geometry,material,o});
  }};
 const base=Object.getOwnPropertyDescriptor(renderer,'renderBufferDirect');
 const dr=makePostSide4Draw({renderer,scene,camera,owner,sourceMaterial:oldMat,branch:()=>p,permit:()=>baseLive,
  chooseMaterial:()=>elected.current()?enriched:undefined});
 const start=(include=true)=>{if(include)elected.offer(option);assert.equal(elected.seal(),true);};
 function paint(before=()=>{},after=()=>{}){
  const counter=renderer.info.render.calls;
  const decision=dr.paint(()=>{
   renderer.info.render.frame++;before();renderer.renderBufferDirect(camera,scene,source,oldMat,owner,null);after();
  });
  assert.equal(renderer.info.render.calls,counter+1);assert.equal(carrier.visible,false);
  assert.deepEqual(Object.getOwnPropertyDescriptor(renderer,'renderBufferDirect'),base);
  assert.equal(owner.geometry,source);assert.equal(owner.material,oldMat);
  return decision;
 }
 return {start,paint,draws,art,source,baseline,enriched,oldMat,loseCover:()=>{coverLive=false;},
  loseBase:()=>{baseLive=false;},throwCleanup:()=>{throwOnCleanup=true;},count:()=>retired};
}
test('baseline still paints exactly once when cover is absent at trusted Begin',()=>{
 const x=rig();x.start(false);
 assert.equal(x.paint(),'authored');
 assert.equal(x.draws[0].geometry,x.art);assert.equal(x.draws[0].material,x.baseline);assert.equal(x.count(),0);
});
test('cover-only loss during same world render before sorted Q does not discard baseline',()=>{
 const x=rig();x.start();x.throwCleanup();
 assert.equal(x.paint(x.loseCover),'authored');
 assert.equal(x.draws[0].material,x.baseline);assert.equal(x.count(),1);
});
test('cover-only loss after Q stays authored and next normal frame uses baseline without replay',()=>{
 const x=rig();x.start();
 assert.equal(x.paint(undefined,x.loseCover),'authored');
 assert.equal(x.draws[0].material,x.enriched);
 assert.equal(x.paint(),'authored');
 assert.equal(x.draws[1].material,x.baseline);assert.equal(x.count(),1);
});
test('shared owner loss returns to stock exactly once instead',()=>{
 const x=rig();x.start();
 assert.equal(x.paint(x.loseBase),'stock');
 assert.equal(x.draws[0].geometry,x.source);assert.equal(x.draws[0].material,x.oldMat);
});
test('preparation reads ready without electing and the warmed option follows seat registration',()=>{
 const src=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.equal(src.split('westSeat?.arm()').length,2);
 assert.match(src,/if\(!present\(\)\|\|!p\.ready\(\)\)\{p\.retire\(\);return;\}\s*westSeat=p;\s*p\.warmCover\(\);/);
});
