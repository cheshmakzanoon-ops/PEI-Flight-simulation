import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {northCapeLightOption,NORTH_CAPE_LIGHT_ROUTE,NORTH_CAPE_LIGHT_SITE,withoutNorthCapeLightStock,retainNorthCapeLightStock} from '../src/app/north-cape-light-option.ts';
import {landmarkPreviewCard} from '../src/app/landmark-preview-dispatch.ts';
import {eastPointWallOption} from '../src/render/east-wall-preview.ts';
import {hangar9Consent} from '../src/app/hangar9-preview-option.ts';
import {eastRoofChoice,eastRimConsent} from '../src/app/east-roof-rim-option.ts';
import {capeTryonSkySeatStandardQuery,withoutCapeTryonSkySeatStock,standardKingsFieldShoulder} from '../src/app/scenery-profile.ts';
import {mappedCrossingsRequested} from '../src/render/mapped-crossings.ts';
import {Script} from 'node:vm';
import ts from 'typescript';
import {northCapeMode,NORTH_CAPE_TERRAIN_SHA as source} from '../src/render/north-cape-stream.ts';
import {createNorthCapeLightPreview,northCapeLightPrograms} from '../src/render/north-cape-light-preview.ts';
import {northCapeLightSeat} from '../src/render/north-cape-light-seat.ts';
import {Terrain} from '../src/sim/terrain.ts';
import {Cover} from '../src/sim/cover.ts';
import {facet} from '../src/sim/coastal-terrain.ts';

const route=NORTH_CAPE_LIGHT_ROUTE,offer='?departure='+route+'&northCapeLightPreview';
const after=()=>new Promise<void>(r=>setImmediate(r));
test('ordinary North Cape course and legacy comparison leave all wind and foreign options independent',()=>{
 assert.deepEqual(northCapeLightOption(offer),{route:true,visible:true,explicit:true,standardSearch:'?departure='+route});
 assert.deepEqual(northCapeLightOption('?departure='+route),{route:true,visible:true,explicit:false,standardSearch:'?departure='+route});
 assert.deepEqual([NORTH_CAPE_LIGHT_SITE.lon,NORTH_CAPE_LIGHT_SITE.lat,NORTH_CAPE_LIGHT_SITE.heading,NORTH_CAPE_LIGHT_SITE.height],
   [-63.9899933905085,47.056930528550176,270,57]);
 assert.equal(northCapeLightOption(offer+'&scenery=standard').visible,true);
 for(const suffix of ['&northCapeLightPreview','&eastPointWallPreview=1','&scenery=detail','&woodIslandsDryGrade=1',
  '&townWalls','&departure=northcape-wind-low','&diagnostics&diagnostics','&northCapeStandReview','&northCapeWind','&stockNorthCapeWind']){
  assert.equal(northCapeLightOption(offer+suffix).visible,false,suffix);
 }
 assert.equal(northCapeLightOption(offer+'=1').route,false);
 assert.equal(northCapeLightOption(offer+'&stockNorthCapeLight').visible,false);
 assert.equal(northCapeLightOption('?departure='+route+'&stockNorthCapeLight').visible,false);
 const wind=['?departure=northcape-wind-low','?departure=northcape-wind-low&northCapeWind','?departure=northcape-wind-low&stockNorthCapeWind'];
 for(const s of wind)assert.equal(northCapeMode(new URLSearchParams(northCapeLightOption(s).standardSearch)),northCapeMode(new URLSearchParams(s)));
 const foreign='?departure=basin-head-low&basinChannel&survey=one%20two';
 assert.equal(northCapeLightOption(foreign).standardSearch,foreign);
 const east='?departure=east-light&eastPointWallPreview=1';
 assert.equal(northCapeLightOption(east).standardSearch,east);
 assert.equal(eastPointWallOption(east+'&northCapeLightPreview').stockSearch,'departure=east-light&northCapeLightPreview=');
 assert.equal(northCapeLightOption(eastPointWallOption(east+'&northCapeLightPreview').stockSearch).standardSearch,'departure=east-light');
 assert.equal(northCapeLightOption('?departure=elsewhere&northCapeLightPreview&bad=one%20two').standardSearch,'?departure=elsewhere&bad=one%20two');
});
test('Dispatch comparison keeps the same course, old preview link, anchor and other exact arguments',()=>{
 const old='https://example.invalid/PEI/'+offer+'&diagnostics=%31#help';
 for(const u of [old,old.replace('&northCapeLightPreview','')]){
  const normal=landmarkPreviewCard(u,route)!;assert.equal(normal.action,'Use original scenery');
  const off=new URL(normal.url!);assert.equal(off.searchParams.get('departure'),route);
  assert.equal(northCapeLightOption(off.search).visible,false);
  assert.equal(northCapeLightOption(off.search).explicit,u===old);
  assert(off.search.includes('diagnostics=%31'));assert.equal(off.hash,'#help');
  const stock=landmarkPreviewCard(off.href,route)!;assert.equal(stock.action,'Show Standard lighthouse');
  assert.equal(northCapeLightOption(new URL(stock.url!).search).visible,true);
 }
 assert.equal(landmarkPreviewCard(old,'northcape-wind-low'),undefined);
 assert.equal(landmarkPreviewCard(old.replace('#help','&northCapeWind#help'),route)?.status,'blocked');
});

test('raw new off projection is independent of Tryon and older direct consent, including peer Dispatch cards',()=>{
 const local='stockNorthCapeLight',tryon='stockCapeTryonSkySeat';
 const peers=(q:string)=>withoutCapeTryonSkySeatStock(withoutNorthCapeLightStock(q));
 for(const [label,q,read] of [
  ['crossings','?departure=harbour-low&diagnostics=%31',q=>mappedCrossingsRequested(new URLSearchParams(q))],
  ['East Standard','?departure=east-light',q=>eastRoofChoice(q)==='standard'],
  ['East explicit','?departure=east-light&eastPointRimPreview=1',eastRimConsent],
  ['Kings measured','?departure=kings-fields',q=>standardKingsFieldShoulder(new URLSearchParams(q))],
  ['Hangar 9','?departure=cysu&hangar9ApronPreview=1',hangar9Consent],
  ['Tryon','?departure=cape-tryon-coast',q=>capeTryonSkySeatStandardQuery(new URLSearchParams(q))],
 ] as const){
  assert.equal(read(q),true,label);
  assert.equal(peers(q+'&'+local+'&'+tryon),q,label);
  assert.equal(read(peers(q+'&'+local+'&'+tryon)),true,label);
 }
 assert.equal(northCapeLightOption('?departure='+route+'&'+tryon).visible,true);
 for(const tag of ['capeTryonSkySeatReview','capeTryonRockReview','capeTryonWaterReview',tryon+'=other',tryon+'&'+tryon])
  assert.equal(northCapeLightOption('?departure='+route+'&'+tag).route,false,tag);
 assert.equal(capeTryonSkySeatStandardQuery(new URLSearchParams(withoutNorthCapeLightStock('?departure=cape-tryon-coast&'+tryon+'&'+local))),false);
 const dual='https://example.invalid/PEI/?departure='+route+'&'+local+'&'+tryon+'&diagnostics=%31#here';
 const on=landmarkPreviewCard(dual,route)!;assert.equal(on.action,'Show Standard lighthouse');
 assert.equal(on.url,'https://example.invalid/PEI/?'+tryon+'&diagnostics=%31&departure='+route+'#here');
 assert.equal(new URL(landmarkPreviewCard(on.url!,route)!.url!).searchParams.has(tryon),true);
 const hangar=landmarkPreviewCard(dual,'cysu')!;
 assert.equal(hangar.status,'available');
 assert.equal(hangar9Consent(peers(new URL(hangar.url!).search)),true);
 assert.equal(new URL(hangar.url!).searchParams.has(local),true);
 assert.equal(new URL(hangar.url!).searchParams.has(tryon),true);
 const conflicting='?departure=cysu&hangar9ApronPreview=1&northCapeLightPreview&'+local;
 assert.equal(hangar9Consent(peers(conflicting)),false);
 assert.equal(northCapeLightOption(conflicting).route,false);
 assert.equal(landmarkPreviewCard('https://example.invalid/PEI/'+conflicting,'cysu')?.status,'blocked');
 const abusive=offer+'&eastPointWallPreview=1&'+local;
 assert.equal(northCapeLightOption(abusive).route,false);
 assert.equal(retainNorthCapeLightStock('?departure=other&diagnostics=%31','?'+local+'=%31'),
  'departure=other&diagnostics=%31&'+local+'=%31');
});

test('actual Dispatch handoff borrows Chase only for the registered course, restores on a different choice or launch',()=>{
 const text=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const head='let capeSavedView:number|undefined;',tail='const capeGL=';
 const fragment=text.slice(text.indexOf(head),text.indexOf(tail));
 const impl=new Script(ts.transpile(`(function(){${fragment}
   return {procedure:capeLightDispatchCamera,read:()=>[view,snap]};})()`,{target:ts.ScriptTarget.ES2022}));
 assert(text.includes("if(after==='dispatch'){\n     capeLightDispatchCamera(ui.selected);"));
 // A separate, explicit Georgetown preview may refuse its own click without
 // proceeding to a departure; the original Cape path and guards still follow.
 const start=text.indexOf("const start=(i:number,trustedBegin=false");
 const restore=text.indexOf("capeLightDispatchCamera(i,true);",start);
 const firstGuard=text.indexOf("if(civicSite",start);
 assert(start>=0&&restore>start&&firstGuard>restore,'restore Chase before any original departure guard');
 assert(text.includes("capeLightDispatchCamera(i);\n   if(i!==activeSite"));
 for(const old of [1,2]){
  const changes:string[]=[],ui={mode:'dispatch',setCamera:(v:string)=>changes.push(v)};
  const lightOption={visible:true};
  const run=impl.runInNewContext({capeLightRoute:(i:number)=>i===4,lightOption,ui,view:old,snap:false,names:['Chase','Cockpit','Wide chase']});
  lightOption.visible=false;run.procedure(4);assert.deepEqual(Array.from(run.read()),[old,false]);
  lightOption.visible=true;
  run.procedure(5);assert.deepEqual(Array.from(run.read()),[old,false]);
  run.procedure(4);assert.deepEqual(Array.from(run.read()),[0,true]);
  run.procedure(5);assert.deepEqual(Array.from(run.read()),[old,true]); // backed out before Begin
  ui.mode='map';run.procedure(4);assert.deepEqual(Array.from(run.read()),[old,true]); // never arms from Atlas
  ui.mode='dispatch';run.procedure(4);run.procedure(5,true); // foreign direct start restores
  assert.deepEqual(Array.from(run.read()),[old,true]);
  run.procedure(4);run.procedure(4,true);run.procedure(5);
  assert.deepEqual(Array.from(run.read()),[0,true]); // the actual local flight owns Chase
  assert.deepEqual(changes,['Chase',old===1?'Cockpit':'Wide chase','Chase',old===1?'Cockpit':'Wide chase','Chase']);
 }
});

const root=new URL('../public/world/',import.meta.url);
const tm=JSON.parse(readFileSync(new URL('terrain.json',root),'utf8'));
const cm=JSON.parse(readFileSync(new URL('cover.json',root),'utf8'));
const unpack=(name:string)=>Uint8Array.from(gunzipSync(readFileSync(new URL(name,root))));
const D=new Int16Array(unpack(tm.file).buffer),C=unpack(cm.file);
const green={still:()=>true,frame:()=>true,before:()=>true};
function fixture(terrain=source,link:Parameters<typeof createNorthCapeLightPreview>[3]=async()=>green, shifted=0){
 const scene=new T.Scene(),stock=new Terrain(tm,D),cover=new Cover(cm.width,cm.height,C.slice());
 const sw=(stock.right-stock.left)/32,sd=(stock.bottom-stock.top)/22,x0=stock.left+sw*5,z0=stock.top;
 const geometry=new T.PlaneGeometry(sw,sd,112,112).rotateX(-Math.PI/2);
 const p=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
 for(let i=0;i<p.count;i++){const x=p.getX(i)+x0+sw/2,z=p.getZ(i)+z0+sd/2;p.setY(i,stock.atlasElevation(x,z)+.12);uv.setXY(i,...stock.uv(x,z));}
 const material=new T.ShaderMaterial(),mesh=new T.Mesh(geometry,material);mesh.position.set(x0+sw/2,0,z0+sd/2);scene.add(mesh);scene.updateMatrixWorld(true);
 const origin=[x0+sw/2,0,z0+sd/2] as const;
 let has=true;
 const world={
  terrain:stock,cover,
  northCapeLightGroundOwner:()=>has?{mesh,geometry:mesh.geometry,material,origin}:undefined,
  visualGroundHeight:(x:number,z:number)=>{
   const u=(x-x0)*112/sw,v=(z-z0)*112/sd,i=Math.floor(u),j=Math.floor(v),k=j*113+i;
   return facet(u-i,v-j,p.getY(k),p.getY(k+1),p.getY(k+113),p.getY(k+114))+shifted;
  },
 } as Parameters<typeof createNorthCapeLightPreview>[1];
 return {scene,mesh,world,actor:createNorthCapeLightPreview(scene,world,terrain,link),
  unset:()=>{has=false;},restore:()=>{has=true;},raise:()=>{shifted+=.01;}};
}

test('fixed 5-0 SE stock facet seats every point in the dry square and refuses changed vertices, wet, LOD and transform',()=>{
 const f=fixture(),q=northCapeLightSeat(f.world,f.scene)!;
 assert(q.still());
 assert(Math.abs(q.base-5.209488561540124)<1e-9);
 assert(Math.abs(q.groundMin-5.229488879264795)<1e-8);
 assert(Math.abs(q.groundMax-5.417985031729604)<1e-8);
 assert(Math.abs(q.minimumCover-83.83196226950531)<1e-8);
 f.unset();assert.equal(q.still(),false);f.restore();assert(q.still());
 f.mesh.position.x+=.001;assert.equal(q.still(),false);f.mesh.position.x-=.001;assert(q.still());
 f.mesh.geometry.setDrawRange(0,9);assert.equal(q.still(),false);f.mesh.geometry.setDrawRange(0,Infinity);
 const i=f.mesh.geometry.getIndex()!,row=(89*112+107)*6,old=i.getX(row);i.setX(row,old+1);assert.equal(q.still(),false);
 i.setX(row,old);assert(q.still());
 const n=f.mesh.geometry.getAttribute('normal') as T.BufferAttribute;
 n.setX(10164,.1);assert.equal(q.still(),false);n.setX(10164,0);assert(q.still());
 const normal=n.array;n.array=normal.slice();assert.equal(q.still(),false);n.array=normal;assert(q.still());
 f.mesh.geometry.getAttribute('uv').needsUpdate=true;assert.equal(q.still(),false);
 const v=fixture();v.world.cover.bytes.fill(0);assert.equal(northCapeLightSeat(v.world,v.scene),undefined);
 const w=fixture();w.raise();assert.equal(northCapeLightSeat(w.world,w.scene),undefined);
});

test('the selected Ready departure remains detached until displayed trusted Begin and loses the lease on mutation',async()=>{
 const {scene,actor,raise}=fixture();
 actor.dispatch(true,true);assert.equal(actor.phase,'waiting');await after();
 assert.equal(actor.phase,'ready');assert.equal(scene.children.length,1); // old land only
 actor.begin(true,true,true);assert.equal(actor.phase,'active');
 actor.update(true,true);assert.equal(scene.children.length,2);assert.equal(actor.state.mounted,true);
 assert.equal(scene.children[1].children.length,3);
 raise();actor.update(true,true);assert.equal(actor.phase,'held');assert.equal(actor.state.mounted,false);
 assert.equal(scene.children.length,1);
});
test('early and simulated Begin cannot install later; fresh Dispatch can rearm',async()=>{
 let go:(p:typeof green)=>void=()=>{};
 const f=fixture(source, async()=>new Promise(r=>{go=r;})),a=f.actor;
 a.dispatch(true,true);await after();a.begin(true,true,true);go(green);await after();
 a.update(true,true);assert.equal(a.phase,'held');assert.equal(f.scene.children.length,1);
 a.freshDispatch();a.dispatch(true,true);await after();go(green);await after();
 assert.equal(a.phase,'ready');a.begin(true,false,true);a.update(true,true);assert.equal(a.phase,'held');
 a.freshDispatch();a.dispatch(true,true);await after();go(green);await after();
 a.begin(true,true,true);a.update(true,true);assert.equal(a.phase,'active');f.unset();a.update(true,true);
 assert.equal(a.phase,'held');assert.equal(f.scene.children.length,1);
});
test('wrong source, changed renderer, changed program or a different selection stay original',async()=>{
 const bad=fixture('other');bad.actor.dispatch(true,true);bad.actor.begin(true,true,true);bad.actor.update(true,true);
 assert.equal(bad.scene.children.length,1);
 let alive=true;
 const {actor,scene}=fixture(source,async()=>({...green,still:()=>alive}));actor.dispatch(true,true);await after();actor.begin(false,true,false);actor.update(false,true);
 assert.equal(scene.children.length,1);
 actor.freshDispatch();actor.dispatch(true,true);await after();actor.begin(true,true,true);actor.update(true,false);
 assert.equal(actor.phase,'held');assert.equal(scene.children.length,1);
 actor.freshDispatch();actor.dispatch(true,true);await after();actor.begin(true,true,true);alive=false;actor.update(true,true);
 assert.equal(actor.phase,'held');assert.equal(scene.children.length,1);
});

function rendererProgramFixture(scene=new T.Scene()){
 const hemi=new T.HemisphereLight(0xe3eeff,0x78654c,1.48),sun=new T.DirectionalLight(0xffedda,2.2);
 sun.position.copy(new T.Vector3(-.60,.74,-.31).normalize()).multiplyScalar(40000);scene.add(hemi,sun);
 const env=new T.Texture();env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.77;
 scene.environmentRotation.y=-.512*Math.PI*2;
 const cam=new T.PerspectiveCamera(),states=new Map<T.Material,{currentProgram:object;uniforms:Record<string,{value:unknown}>}>(),programs=new Set();
 const shared=T.UniformsUtils.clone(T.ShaderLib.standard.uniforms);
 shared.ambientLightColor.value=[0,0,0];shared.lightProbe.value=Array.from({length:9},()=>new T.Vector3());
 shared.directionalLights.value=[{direction:new T.Vector3()}];shared.hemisphereLights.value=[{direction:new T.Vector3()}];
 let linked=true,compileCalls=0,framebuffer:object|null=null;
 const calls:T.Object3D[]=[];
 const gl={isProgram:(p:object)=>programs.has(p),getProgramParameter:()=>linked,LINK_STATUS:313,DRAW_FRAMEBUFFER_BINDING:36006,
  getParameter:(enum_:number)=>enum_===36006?framebuffer:undefined};
 const native:T.WebGLRenderer['renderBufferDirect']=(_c,_s,_g,_m,o)=>{calls.push(o);};
 const r={getContext:()=>gl,shadowMap:{type:T.PCFShadowMap},renderBufferDirect:native,properties:{get:(m:T.Material)=>states.get(m)},compile:(g:T.Group)=>{
  compileCalls++;return new Set(g.children.map(q=>{
   const m=(q as T.Mesh<T.BufferGeometry,T.Material>).material,p={};programs.add(p);
   const uniforms=Object.fromEntries(Object.entries(shared).map(([k,u])=>[k,{value:u.value}]));
   states.set(m,{currentProgram:{program:p,isReady:()=>true},uniforms});return m;
  }));
 }} as unknown as T.WebGLRenderer;
 const link=northCapeLightPrograms(r,scene,cam,(expected=native)=>r.renderBufferDirect===expected);
 return {scene,cam,r,native,link,hemi,sun,env,states,calls,shared,
  framebuffer:(v:object|null)=>{framebuffer=v;},
  unlinked:()=>{linked=false;},compileCalls:()=>compileCalls};
}
const group=()=>{
 const g=new T.Group();g.add(new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial()),
  new T.Mesh(new T.BufferGeometry(),new T.MeshPhysicalMaterial({transparent:true,opacity:.49,depthWrite:false})));return g;
};
test('program handshake pins both compiled opaque/pane roles, exact World inputs and actual r187 live lighting storage; never draws',async()=>{
 const m=rendererProgramFixture(),groups=[group(),group()] as const,abort=new AbortController();
 const stamp=await m.link(groups,abort.signal);
 assert.equal(m.compileCalls(),2);assert.equal(stamp?.still(),true);
 assert.equal(stamp?.frame(),true);assert.equal(stamp?.before(m.native),true);
 m.framebuffer({});assert.equal(stamp?.before(m.native),false);m.framebuffer(null);
 const alien=new T.Group();m.scene.add(alien);
 const zeroProbe=new T.LightProbe();zeroProbe.intensity=0;alien.add(zeroProbe);
 assert.equal(stamp?.frame(),false); // an invisible-looking lightsState variant still selects new code
 zeroProbe.removeFromParent();assert.equal(stamp?.frame(),true);
 (m.shared.pointLights.value as unknown[]).push({});assert.equal(stamp?.before(m.native),false);
 (m.shared.pointLights.value as unknown[]).pop();
 m.env.needsUpdate=true;assert.equal(stamp?.frame(),false);
 abort.abort();assert.equal(stamp?.still(),false);
 m.unlinked();assert.equal(await m.link(groups,new AbortController().signal),undefined);
 (groups[0].children[1] as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>).material.depthWrite=true;
 assert.equal(await m.link(groups,new AbortController().signal),undefined);
 assert.equal(m.compileCalls(),4);assert.deepEqual(m.calls,[]);
});

test('first sorted role checks both material and live light state, refuses the entire new pair, and does not touch a stock peer',async()=>{
 for(const change of ['none','probe-before-sort','light-before-first-role','pane-before-first-role','lost-program-before-first-role','attached-group-transform','exception'] as const){
  let m:ReturnType<typeof rendererProgramFixture>;
  const f=fixture(source,(g,s)=>m.link(g,s));m=rendererProgramFixture(f.scene);
  f.actor.dispatch(true,true);await after();assert.equal(f.actor.phase,'ready',change);
  f.actor.begin(true,true,true);f.actor.update(true,true);assert.equal(f.actor.state.mounted,true,change);
  const lod=f.scene.children.find(o=>o instanceof T.LOD)!,[solid,pane]=lod.children[0].children as
   T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>[];
  const [r,cam,s]=[m.r,m.cam,m.scene],draw=(o:T.Mesh)=>r.renderBufferDirect(cam,s,o.geometry,o.material,o,null);
  const error=new Error('old renderer refused before art');
  if(change==='probe-before-sort'){
   const carrier=new T.Group();carrier.add(new T.LightProbe());s.add(carrier);
  }
  if(change==='attached-group-transform')lod.children[0].position.x=.01;
  const paint=()=>f.actor.render(r,cam,()=>{
   draw(f.mesh);
   if(change==='exception')throw error;
   if(lod.parent!==s)return;
   if(change==='light-before-first-role')(m.shared.pointLights.value as unknown[]).push({});
   if(change==='pane-before-first-role')pane.material.roughness=.97;
   if(change==='lost-program-before-first-role')m.states.get(pane.material)!.currentProgram={};
   draw(solid);draw(pane);
  });
  if(change==='exception')assert.throws(paint,e=>e===error);
  else paint();
  assert.equal(r.renderBufferDirect,m.native,change);
  assert.deepEqual(m.calls,change==='none'?[f.mesh,solid,pane]:[f.mesh],change);
  assert.equal(f.actor.phase,change==='none'?'active':'held',change);
  assert.equal(f.actor.state.solidDraws,change==='none'?1:0,change);
  assert.equal(f.actor.state.paneDraws,change==='none'?1:0,change);
 }
});
