import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {DALTON_CAMPUS_ROUTE,DALTON_CAMPUS_TERRAIN,daltonCampusRequested,daltonCampusSiteAdmitted,daltonCampusTakeReady,daltonCampusReloadFallback} from '../src/app/dalton-campus-option.ts';
import {DALTON_STOCK_VERTICES,DALTON_HIP_VERTICES,daltonPeerVertices,prepareDaltonRoofSeat} from '../src/render/dalton-campus-roof-seat.ts';
import {sceneryDeparture,sceneryOptions,switchSceneryURL,standardKingsFieldShoulder,standardPrinceLandscapeRequested} from '../src/app/scenery-profile.ts';
import {tignishRoofRequested} from '../src/render/tignish-neighbour-roofs.ts';
import {spawn} from '../src/sim/flight.ts';
import {SITES} from '../src/sim/places.ts';

test('Dalton accepts only the single literal opt-in and canonical Standard/diagnostics',()=>{
 const d='departure=dalton-studio-campus';
 for(const q of [d,d+'&scenery=standard','scenery=standard&'+d,d+'&diagnostics',d+'&scenery=standard&diagnostics='])
  assert.equal(daltonCampusRequested('?'+q),true,q);
 for(const q of ['',d+'&',d+'&&diagnostics','departure=dalton%2Dstudio-campus','Departure=dalton-studio-campus','departure=Dalton-studio-campus',
  d+'&'+d,d+'&departure=charlottetown',d+'&scenery=detail',d+'&scenery=Standard',d+'&scenery=',d+'&scenery=standard&scenery=standard',
  d+'&diagnostics=1',d+'&diagnostics&diagnostics=',d+'&buildingShadows',d+'&capitalSourceRoof',d+'&irrelevant=0','departure=kings-fields',
  'departure=kings-fields&daltonRoof=1','departure=dalton-studio-campus%20',d+'#test'])
  assert.equal(daltonCampusRequested('?'+q),false,q);
 assert.equal(daltonCampusRequested(d),false);
});
test('public departure order and peer authorization are unchanged; fresh URLs reopen stock',()=>{
 const q='?departure=dalton-studio-campus', ids0=SITES.map(v=>v.id);
 for(const query of ['','?departure=kings-fields','?departure=prince-grassland','?departure=tignish-neighbour-roofs','?scenery=detail','?departure=northcape-light-low&stockNorthCapeLight']){
  assert.equal(daltonCampusRequested(query),false);
  assert.deepEqual(SITES.map(v=>v.id),ids0);
  assert.equal(daltonCampusReloadFallback(undefined,false),undefined);
 }
 assert.equal(ids0.includes(DALTON_CAMPUS_ROUTE.id),false);
 assert.equal(sceneryDeparture(q,ids0),0);
 const local=[...ids0,DALTON_CAMPUS_ROUTE.id];
 assert.equal(sceneryDeparture(q,local),ids0.length);
 assert.equal(tignishRoofRequested(sceneryOptions(q)),true);
 assert.equal(standardKingsFieldShoulder(sceneryOptions('?departure=kings-fields')),true);
 assert.equal(standardPrinceLandscapeRequested('?departure=prince-grassland&stockDaltonRoofFinish=oops'),false);
 const base={['northcape-light-low']:'northcape-wind-low'};
 assert.equal(daltonCampusReloadFallback(base,false),base);
 const fallback=daltonCampusReloadFallback(base,true)!;
 assert.equal(fallback['northcape-light-low'],'northcape-wind-low');
 const detail=new URL(switchSceneryURL('https://example.invalid/'+q,true,fallback[DALTON_CAMPUS_ROUTE.id]));
 assert.equal(detail.searchParams.get('departure'),'charlottetown');
 assert.equal(daltonCampusRequested(detail.search),false);
 assert.deepEqual(SITES.map(v=>v.id),ids0);
});
test('real spawn is the original route; all missing/different ready controls refuse',()=>{
 const f=spawn(DALTON_CAMPUS_ROUTE,()=>({height:11.311308517139532,land:true,runway:false}));
 assert(Math.abs(f.x-4176.5304363603045)<=2e-12);assert.equal(f.z,27073.057348314615);
 assert(Math.abs(f.y-67.31130851713953)<1e-12);assert.equal(f.status,'flying');
 assert.equal(daltonCampusSiteAdmitted(true,DALTON_CAMPUS_TERRAIN,f.x,f.z,true,11.191308517139532),true);
 assert.equal(daltonCampusSiteAdmitted(false,DALTON_CAMPUS_TERRAIN,f.x,f.z,true,11.191308517139532),false);
 assert.equal(daltonCampusSiteAdmitted(true,'different',f.x,f.z,true,11.191308517139532),false);
 assert.equal(daltonCampusSiteAdmitted(true,DALTON_CAMPUS_TERRAIN,f.x,f.z,false,11.191308517139532),false);
 assert.equal(daltonCampusSiteAdmitted(true,DALTON_CAMPUS_TERRAIN,f.x,f.z,true,11.20131),false);
 const ready={trusted:true,dispatch:true,matching:true,painted:true,shown:true,stockPath:true,origin:{x:f.x,z:f.z},x:f.x,y:f.y,z:f.z,time:f.time,heading:f.heading};
 assert.equal(daltonCampusTakeReady(ready),true);
 for(const k of ['trusted','dispatch','matching','painted','shown','stockPath'])assert.equal(daltonCampusTakeReady({...ready,[k]:false}),false,k);
 for(const k of ['x','y','z','time','heading'] as const)assert.equal(daltonCampusTakeReady({...ready,[k]:ready[k]+.001}),false,k);
});
function batch(n:number){
 const g=new T.BufferGeometry();
 for(const [name,size] of [['position',3],['normal',3],['uv',2],['color',3],['topFlag',1]] as const)
  g.setAttribute(name,new T.Float32BufferAttribute(n*size,size));
 g.setAttribute('facadeStyle',new T.Uint8BufferAttribute(n,1));g.getAttribute('normal').needsUpdate=true;
 g.computeBoundingSphere();
 return g;
}
function setup(){
 const stock=batch(DALTON_STOCK_VERTICES),hip=batch(DALTON_HIP_VERTICES);
 const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true}),scene=new T.Scene(),g=new T.Mesh(stock,mat),h=new T.Mesh(hip,mat);
 scene.add(g);
 let registered:T.Object3D|undefined=g;
 const seat=prepareDaltonRoofSeat(g,h,scene,()=>registered,mat)!;
 const item={object:g,geometry:stock,material:mat,group:null};
 return {stock,hip,g,h,mat,scene,item,seat,setOwner:(o:T.Object3D|undefined)=>registered=o};
}
test('ordered old draw readiness and trusted preparation do not add an object or material',()=>{
 const {stock,hip,g,h,mat,scene,item,seat}=setup();
 assert(seat.ready());assert.equal(h.parent,null);assert.deepEqual(scene.children,[g]);
 assert.equal(seat.matchesStockDraw([]),false);assert.equal(seat.matchesStockDraw([item,item]),false);
 assert.equal(seat.matchesStockDraw([{...item,group:{}}]),false);
 assert.equal(seat.matchesStockDraw([{...item,geometry:hip}]),false);
 assert.equal(seat.matchesStockDraw([item]),true);
 assert.equal(seat.begin(false),false);assert.equal(g.geometry,stock);
 assert.equal(seat.begin(true),true);assert.equal(g.geometry,hip);assert.equal(g.material,mat);
 assert.equal(seat.matchesStockDraw([item]),false);
 seat.frame(true);assert.equal(g.geometry,hip);seat.frame(false);assert.equal(g.geometry,stock);
 seat.frame(true);assert.equal(g.geometry,stock,'no spontaneous reentry');
});
test('every nonparticipant vertex byte and every supported draw ABI input matters',()=>{
 const {stock,hip}=setup();assert(daltonPeerVertices(stock,hip));
 for(const field of ['position','normal','uv','color','topFlag','facadeStyle']){
  const a=hip.getAttribute(field);
  a.setX(9000,1);assert(!daltonPeerVertices(stock,hip),field+' prefix');a.setX(9000,0);
  a.setX(11000,1);assert(!daltonPeerVertices(stock,hip),field+' suffix');a.setX(11000,0);
 }
 hip.getAttribute('position').setX(9800,1);assert(daltonPeerVertices(stock,hip),'signed row itself can differ');
 hip.setIndex([0,1,2]);assert(!daltonPeerVertices(stock,hip));
 const q=setup();q.hip.getAttribute('normal').needsUpdate=true;assert.equal(q.seat.begin(true),false);
});
test('foreign mesh, renderer-mutating material, and eviction fail closed',()=>{
 for(const mutate of [
  (q:ReturnType<typeof setup>)=>q.mat.transparent=true,
  (q:ReturnType<typeof setup>)=>q.mat.defines.X=1,
  (q:ReturnType<typeof setup>)=>q.mat.toneMapped=false,
  (q:ReturnType<typeof setup>)=>q.g.renderOrder=5,
  (q:ReturnType<typeof setup>)=>q.setOwner(undefined),
  (q:ReturnType<typeof setup>)=>q.hip.getAttribute('position').array=new Float32Array(DALTON_HIP_VERTICES*3)
 ]){
  const q=setup();assert(q.seat.begin(true));mutate(q);q.seat.frame(true);assert.equal(q.g.geometry,q.stock);assert(!q.seat.active);
 }
 const q=setup();assert(q.seat.begin(true));
 const foreign=new T.BufferGeometry();q.g.geometry=foreign;q.seat.frame(true);assert.equal(q.g.geometry,foreign);
 let dis=0;q.hip.addEventListener('dispose',()=>dis++);q.seat.dispose();q.seat.dispose();assert.equal(dis,1);assert(!q.seat.begin(true));
});
