import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BufferGeometry,Mesh,MeshStandardMaterial,PerspectiveCamera,Scene,ShaderMaterial} from 'three';
import {stillQueuedAfterRoad,submitJunctionMaterial} from '../src/render/souris-road-join/junction/sorted.ts';
import type {Artwork,Context,JoinedRoad,RoadRoofChoice} from '../src/render/souris-road-join/junction/native.types.ts';

const fixture=()=>{
 const stockG=new BufferGeometry(), joined=new BufferGeometry(), published=new BufferGeometry(), above=new BufferGeometry();
 const stock=new MeshStandardMaterial(), asphalt=new MeshStandardMaterial(), originalRoof=new ShaderMaterial();
 const camera=new PerspectiveCamera(),scene=new Scene(), road=new Mesh<BufferGeometry,MeshStandardMaterial>(stockG,stock);
 const roof=new Mesh<BufferGeometry,ShaderMaterial>(above,originalRoof);
 scene.add(road,roof);
 const calls:Array<{material:MeshStandardMaterial;gain:number}>=[], gain={value:0}, gathered=()=>[
  {geometry:joined,material:stock,object:road,group:null},{geometry:roof.geometry,material:originalRoof,object:roof,group:null}
 ];
 let opaque=gathered(), transparent:ReturnType<typeof gathered>=[], live=true;
 const r={renderLists:{get:()=>({opaque,transparent,transmissive:[]})},renderBufferDirect(_c:unknown,_s:unknown,_g:unknown,material:MeshStandardMaterial){
  calls.push({material,gain:gain.value});
 }};
 const context={renderer:r,camera,scene} as unknown as Context;
 const src={owner:{mesh:road,material:stock,geometry:stockG},joined} as unknown as JoinedRoad;
 const art={material:asphalt,gain,currentDraw:()=>true} as unknown as Artwork;
 const choice:RoadRoofChoice={mesh:roof,scene,branch:'above-grade',geometry:above,prefix:published,donor:originalRoof,live:()=>live};
 const same=r.renderBufferDirect;let originalDraws=0;
 const draw=(authorize:()=>boolean)=>{
  const used=submitJunctionMaterial(context,src,art,authorize,()=>{
   originalDraws++;road.geometry=joined;
   try{Reflect.apply(r.renderBufferDirect,r,[camera,scene,joined,stock,road,null]);}
   finally{road.geometry=stockG;}
  });
  assert.equal(r.renderBufferDirect,same);assert.equal(gain.value,0);assert.equal(road.geometry,stockG);
  return used;
 };
 return {context,src,choice,calls,asphalt,stock,draw,originalDraws:()=>originalDraws,
  makeStale(){live=false;},reverse(){opaque.reverse();},duplicate(){opaque.push(opaque[1]);},makeTransparent(){transparent=[opaque[1]];},
  oldChoice:()=>{roof.geometry=published;opaque=gathered();return {...choice,branch:'published',geometry:published} as const;}};
};
test('Souris optional asphalt leaves the old ordering and replaces one material only',()=>{
 const m=fixture(),ok=()=>stillQueuedAfterRoad(m.context,m.src,m.choice);
 assert.equal(m.draw(ok),true);
 assert.equal(m.originalDraws(),1);
 assert.deepEqual(m.calls,[{material:m.asphalt,gain:1}]);
});
test('Souris optional asphalt also accepts the exact still-mounted published roof',()=>{
 const m=fixture(),old=m.oldChoice();
 assert.equal(m.draw(()=>stillQueuedAfterRoad(m.context,m.src,old)),true);
 assert.equal(m.originalDraws(),1);
 assert.deepEqual(m.calls,[{material:m.asphalt,gain:1}]);
});
test('Souris keeps the one stock street draw for a stale, earlier, duplicate or transparent roof',()=>{
 for(const fail of ['makeStale','reverse','duplicate','makeTransparent'] as const){
  const m=fixture();m[fail]();
  assert.equal(m.draw(()=>stillQueuedAfterRoad(m.context,m.src,m.choice)),false);
  assert.equal(m.originalDraws(),1);assert.deepEqual(m.calls,[{material:m.stock,gain:0}]);
 }
});
