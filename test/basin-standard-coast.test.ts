import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {Script} from 'node:vm';
import ts from 'typescript';
import * as T from 'three';
import {basinStandardCoastOption} from '../src/app/basin-standard-coast-option.ts';
import {basinHeadDispatchState,sceneryOptions,standardBasinSandRequested} from '../src/app/scenery-profile.ts';
import {prepareBasinStandardCoast,type BasinCoastBoot} from '../src/render/basin-standard-coast-boot.ts';
import {createBasinFootbridge} from '../src/render/basin-footbridge.ts';
import {createBasinCannery} from '../src/render/basin-cannery.ts';
import {BASIN_CHANNEL as C} from '../src/sim/basin-head-channel.generated.ts';
import {BASIN_GROUND as G} from '../src/sim/basin-bank-relief.generated.ts';
import {Cover} from '../src/sim/cover.ts';
import {WaterInset} from '../src/sim/harbour-cover.ts';
import {OCEAN_Y,Terrain} from '../src/sim/terrain.ts';
import {spawn,step,neutral} from '../src/sim/flight.ts';
import {SITES} from '../src/sim/places.ts';

const selected='?departure=basin-head-low&basinStandardCoast';
test('literal combined Basin scope never converts existing Standard, inlet, wharf or paint controls',()=>{
 const r=basinStandardCoastOption(selected);
 assert.deepEqual(r,{selected:true,requested:true,peerSearch:'?departure=basin-head-low'});
 assert(standardBasinSandRequested(sceneryOptions(r.peerSearch)));
 assert(!sceneryOptions(r.peerSearch).has('basinChannel'));
 assert(basinStandardCoastOption(selected+'&stockBasinSand&diagnostics&scenery=standard').requested);
 assert(!standardBasinSandRequested(sceneryOptions(r.peerSearch+'&stockBasinSand')));
 for(const extra of ['stockBasinSand=1','stockBasinSand=', '%73tockBasinSand','stockBasinSand&stockBasinSand',
  'basinStandardCoast','departure=basin-head-low','diagnostics&diagnostics','scenery=detail','basinChannel',
  'basinWharf','noBasinBank','noBasinFootbridge','noBasinCannery','basinCanneryFinish=1','basinSand',
  'stockNorthCapeLight','stockCapeTryonSkySeat','anything='])
  assert(!basinStandardCoastOption(selected+'&'+extra).requested,extra);
 for(const s of ['?departure=bridge&basinStandardCoast','?departure=basin-head-low&basinStandardCoast=',
  '?departure=basin-head-low&%62asinStandardCoast','?basinStandardCoast']){
  assert(basinStandardCoastOption(s).selected,s);assert(!basinStandardCoastOption(s).requested,s);
 }
 for(const s of ['','?departure=east-light&stockEastRoof','?basinChannel&basinWharf&departure=basin-head-low']){
  assert.deepEqual(basinStandardCoastOption(s),{selected:false,requested:false,peerSearch:s});
 }
 const old='?departure=basin-head-low&basinChannel&basinWharf&opaque=a%20b';
 assert.equal(basinStandardCoastOption(old+'&basinStandardCoast').peerSearch,old);
 assert(basinHeadDispatchState(old).selected);assert(sceneryOptions(old).has('basinWharf'));
});

const local=(p:string)=>readFileSync(new URL('../public/world/'+p,import.meta.url));
const sha=(a:ArrayBufferView)=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const raw=(p:string)=>Uint8Array.from(gunzipSync(local(p)));
const tm=JSON.parse(local('terrain.json').toString()),cm=JSON.parse(local('cover.json').toString());
const h=raw(tm.file),bytes=raw(cm.file),wire=sha(local(cm.file));
const terrain=new Terrain(tm,new Int16Array(h.buffer));
const cover=new Cover(cm.width,cm.height,bytes,undefined,wire,undefined,undefined,sha(bytes));
const inputs={enabled:true,base:'/fixture/',terrain,terrainSha:sha(h),cover};
const packs=new Map([['/fixture/'+C.asset,local(C.asset)],['/fixture/'+G.asset,local(G.asset)]]);
const fetchFrom=(one?:(url:string,b:Buffer)=>Response|Promise<Response>)=>(async(input:RequestInfo|URL,init?:RequestInit)=>{
 assert.equal(init?.redirect,'error');assert(init?.signal instanceof AbortSignal);
 const key=String(input),b=packs.get(key);assert(b,key);
 return one?one(key,b):new Response(Uint8Array.from(b),{headers:{'content-length':String(b.length)}});
}) as typeof fetch;
const actorPins=[
 ['a840d785b9d3b13c92d582f74b1785aee82bd71c1039088b377d3118b8c32e6d','05a23b957a3c2858e286c190f806bfdda37adf00088870fc9839f109dfa1e79b'],
 ['16f6aee03684f71c736c88491fc6fdfe33187e7cb48d55aaff4c1e75505eef52','ed8beeeaa4a590e617cafed6e35ff7f439d46aab6d0a922d49b73384ddfd78ef'],
 ['259e17ed17d3d88a23c36e9cba077f3af98c3cfd30732b3fccd5c6ae17d1f44b','95b54009d33b69e0a28519ada73b479c3c7b4c4f5c305f51ede95ea08909342a'],
 ['421e8c0ff5c240f136714bcc0137252e9fd9fb4fc2d697e8f0a6d4230f641d9e','006dafbbc7887167ee0127891308782f92df7c6d1b6e61a7c867c4286b268d00'],
 ['5a7d965cfd8c5d9a3f83191bac993de96bc7196ae3fc640e68d154fbb90fd8ab',null],
 ['be029a1aabf366891118f41baf92afd0f8bec7cfbd3d87f8f27a7d0ad7b1d7c6',null],
 ['87111fdf4451cb28e392bb54babd67f3c1418c2d8b9292347110ba97e73e3356',null],
 ['7f3f73e856589fae45989de007e51282b70d32686ad8d1c53e3563ec593b6021',null],
 ['d1b0f52cebb485cc95219b06d7e6f3edd383c64e4a3622730806460440d55e73',null],
 ['7d536155051431ee1129ebb29bcaaafd7cd463fea0a6d1077ed0a41742892cbf',null],
 ['d2deea59ecd2fd2eb020223d5f3ba55df08aeb830eaf2ecfca4c2edecc650f63',null],
 ['bcb3a922019c7ffef1d3343ddbf65a3d6eea80d999c5e6f18890806fd93dd6d6',null],
];
const PINS={
 position:'a757132ccb177e52badceb8b56330722bf56e71ca2e15459a932b7a64e8f217e',
 uv:'a1c107c2c434d90ef6dd54176cc228f3ab362b304328d9709c49c4cc7a561214',
 normal:'a9483b31aae5b918bf4b2d1b5c740d8ed6f18f4eb38692477f0105f26f0e7017',
 surveyWeight:'adaf4e0ffd13259e59f6655cc049fd27ec0980c469ac1b6c706dc8086e0a7b79',
 e:'2f07b119b3c37c42e8eb49f41747cc9b7af45bb247758160f9a88304abb661f0',
};
const ids=(g:T.BufferGeometry)=>({...Object.fromEntries(Object.entries(g.attributes).map(([key,att])=>[key,sha(att.array)])),
 e:g.index?sha(g.index.array):null});
function assertStage(q:BasinCoastBoot|undefined):asserts q is BasinCoastBoot{
 assert(q);
 assert.equal(q.cover.bytes,cover.bytes);assert(!cover.basin);assert(!q.actors.parent);
 assert.deepEqual(q.actors.children,[q.bridge,q.cannery]);
 assert.equal(sha(q.cover.basin!.bytes),C.sha256);
 assert.deepEqual(q.data,{foundationProbes:1466,bridgeTriangles:4968,canneryTriangles:1460,nearTriangles:41618});
 assert.deepEqual(ids(q.near),PINS);
 assert.deepEqual([q.bridge,q.cannery].flatMap(g=>g.children).map(o=>{
  const g=(o as T.Mesh).geometry;
  return [sha(g.attributes.position.array),g.index?sha(g.index.array):null];
 }),actorPins);
}
test('real local compressed/decoded handoff yields the same four exact owners before publication',async()=>{
 const a=await prepareBasinStandardCoast(inputs,fetchFrom());
 assertStage(a);
 const b=await prepareBasinStandardCoast(inputs,fetchFrom((_k,w)=>new Response(Uint8Array.from(gunzipSync(w)))));
 assertStage(b);
 assert.notEqual(a.cover,b.cover);
 assert.deepEqual(a.cover.waterInsets,[a.cover.basin]);
});
test('missing, foreign, oversize, ranged, partial, corrupt or late peers publish no actor or cover',async()=>{
 let calls=0,actors=0,closed=false;
 const makers={bridge:(...p:Parameters<typeof createBasinFootbridge>)=>{actors++;return createBasinFootbridge(...p);},
  cannery:createBasinCannery};
 const unwanted=fetchFrom(()=>{calls++;throw Error('unexpected');});
 for(const q of [{...inputs,enabled:false},{...inputs,terrainSha:'other'},
  {...inputs,cover:new Cover(cover.width,cover.height,bytes)}]){
  assert.equal(await prepareBasinStandardCoast(q,unwanted,makers),undefined);
 }
 assert.equal(calls,0);
 for(const path of packs.keys()){
  const bad=(f:(b:Buffer)=>Response)=>fetchFrom((u,b)=>u===path?f(b):new Response(Uint8Array.from(b)));
  for(const choose of [
   ()=>new Response(null,{status:404}), (b:Buffer)=>new Response(Uint8Array.from(b),{status:206}),
   (b:Buffer)=>new Response(Uint8Array.from(b),{headers:{'content-range':'bytes 1-3/4'}}),
   (b:Buffer)=>new Response(Uint8Array.from(b),{headers:{'content-length':'999999000'}}),
   (b:Buffer)=>new Response(Uint8Array.from(b.subarray(0,b.length-1))),
   (b:Buffer)=>{const p=Uint8Array.from(b);p[p.length-1]^=1;return new Response(p);},
   (b:Buffer)=>{const p=Uint8Array.from(gunzipSync(b));p[p.length-1]^=1;return new Response(p);},
   ()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(C.decodedBytes+1));c.close();}})),
  ]){
   assert.equal(await prepareBasinStandardCoast(inputs,bad(choose),makers),undefined,path);
  }
  assert.equal(await prepareBasinStandardCoast(inputs,bad(()=>new Response(new ReadableStream({
   start(){},cancel(){closed=true;}
  }))),makers,50),undefined);
 }
 assert(closed);
 assert.equal(actors,0);
 assert.equal(cover.basin,undefined);
 const never=(async()=>new Promise<Response>(()=>{})) as typeof fetch;
 assert.equal(await prepareBasinStandardCoast(inputs,never,makers,30),undefined);
});

test('pair refuses signed owner collisions, actor failure and unrelated object custody',async()=>{
 const newWater=new WaterInset(raw(C.asset),C);
 const conflicted=new Cover(cover.width,cover.height,bytes,undefined,wire,undefined,newWater,cover.sourceDecodedSha);
 const q=await prepareBasinStandardCoast({...inputs,cover:conflicted},fetchFrom());
 assert.equal(q,undefined);
 assert.equal(conflicted.montague,newWater);assert(!conflicted.basin);
 const allowed=await prepareBasinStandardCoast(inputs,fetchFrom());assertStage(allowed);
 const foreignGrid=new Terrain(tm,terrain.samples,[],[allowed.source.terrain]);
 assert.equal(await prepareBasinStandardCoast({...inputs,terrain:foreignGrid},fetchFrom()),undefined);
 const map=new T.Group(),foreign=new T.Group();map.add(foreign);
 for(const makers of [
  {bridge:()=>undefined,cannery:createBasinCannery},
  {bridge:createBasinFootbridge,cannery:()=>{throw Error('Controlled actor exception');}},
  {bridge:()=>foreign,cannery:createBasinCannery},
  {bridge:createBasinFootbridge,cannery:()=>new T.Group()},
 ]){
  assert.equal(await prepareBasinStandardCoast(inputs,fetchFrom(),makers as never),undefined);
  assert.equal(foreign.parent,map);assert(!cover.basin);
 }
});

test('actual World retains an unmounted fine mesh and selects original N56/N8, with guarded real contact',async()=>{
 // Use published terrain, canopy-free CPU Three scene and an in-memory source.
 // This exercises the exact World.patch/update/surface path, not a GL renderer.
 const app=new URL('../src/',import.meta.url).href;
 const hook=registerHooks({load(u,c,next){
  const out=next(u,c);return u.startsWith(app)&&u.endsWith('.ts')&&out.source?
   {...out,format:'module',source:ts.transpile("import.meta.env={BASE_URL:'/fixture/'};\n"+out.source,
    {target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext})}:out;
 }});
 const {World}=await import('../src/render/world.ts');hook.deregister();
 const saved={doc:globalThis.document,fetch:globalThis.fetch,load:T.TextureLoader.prototype.load};
 Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})},
  fetch:()=>{throw Error('No network is authorized in this CPU World fixture');}});
 T.TextureLoader.prototype.load=()=>new T.Texture();
 try{
  const q=await prepareBasinStandardCoast(inputs,fetchFrom());assertStage(q);
  function make(c:Cover,boot?:BasinCoastBoot,legacy?:BasinCoastBoot['source']){
   const scene=new T.Scene(),args:unknown[]=[scene,terrain,new T.Texture(),{capabilities:{maxTextureSize:4096}},c,new T.Texture()];
   args[11]=true;args[13]=boot?.source??legacy;args[42]=true;args[56]=boot;
   const world:InstanceType<typeof World>=Reflect.construct(World,args);world.details.load=async()=>undefined;
   const internal=world as unknown as {byId:Map<string,{fine?:T.Mesh;coarse:T.Mesh;lod:number;local:T.ShaderMaterial}>;
    basinBootMesh?:T.Mesh;bank:{close:T.Mesh;batches:{mesh:T.Mesh;full:T.BufferGeometry;near:T.BufferGeometry}[]}};
   const patch=internal.byId.get('29-13')!;assert(patch);
   return {world,scene,internal,patch};
  }
  const old=make(cover),a=make(q.cover,q),cached=a.internal.basinBootMesh!;
  const legacy=make(q.cover,undefined,q.source),crossing=legacy.world.basinCrossingGround.bind(legacy.world);
  const bridge=createBasinFootbridge(crossing,(x,z)=>q.cover.distance(terrain,x,z)>=0)!,
   cannery=createBasinCannery(crossing);
  // Old build's authored UV/N/color layouts too, not just artifact-level model labels.
  for(const [newActor,oldActor] of [[q.bridge,bridge],[q.cannery,cannery]]){
   assert.deepEqual(newActor.position.toArray(),oldActor.position.toArray());
   assert.deepEqual(newActor.children.map(o=>ids((o as T.Mesh).geometry)),
    oldActor.children.map(o=>ids((o as T.Mesh).geometry)));
  }
  const [x,,z]=cached.position.toArray(),sweep={x:83608.21716484503,z:13102.483385328425,reserve:32};
  const at=(d:number,n:number)=>{for(const h of [old,a])h.world.update(new T.Vector3(x+d,96,z),n);};
  assert(a.world.basinStandardCoastReady());assert(!a.world.basinStandardCoastReady(sweep));
  assert.equal(cached.parent,null);
  at(0,1);
  assert.equal(a.patch.lod,112);assert.equal(a.patch.fine,cached);assert.equal(cached.parent,a.scene);
  assert(a.internal.bank.close.visible);assert(a.world.basinStandardCoastReady(sweep));
  const wet=[83623.7606108487,13117.435479155985] as const;
  const unchanged=[83740.33645587621,12960.438493983771] as const;
  assert.equal(old.world.surface(...wet).land,true);
  assert.deepEqual(a.world.surface(...wet),{height:OCEAN_Y,land:false,runway:false});
  assert.deepEqual(a.world.surface(...unchanged),old.world.surface(...unchanged));
  const actual=a.world.surface(sweep.x,sweep.z);
  assert.equal(actual.land,true);
  const site=SITES.find(s=>s.id==='basin-head-low')!,flight=spawn(site,a.world.surface.bind(a.world));
  Object.assign(flight,{x:sweep.x,z:sweep.z,y:actual.height+1.39,speed:16});
  let count=0,sample=0;
  step(flight,neutral,(x,z)=>{count++;const r=a.world.surface(x,z);sample=r.height;return r;});
  assert.equal(count,1);assert.equal(flight.y,sample+1.4);assert.equal(flight.notice,'Terrain contact');
  const compare=(a:T.BufferGeometry,b:T.BufferGeometry)=>{
   const {surveyWeight,...i}=ids(a);assert.deepEqual(i,ids(b));
   if(surveyWeight)assert(a.getAttribute('surveyWeight').array.every((v:number)=>v===0));
  };
  at(6500,2);
  assert.equal(a.patch.lod,56);assert.equal(old.patch.lod,56);assert.equal(cached.parent,null);assert(!cached.visible);
  compare(a.patch.fine!.geometry,old.patch.fine!.geometry);
  assert(a.world.basinStandardCoastReady()&&!a.world.basinStandardCoastReady(sweep));
  assert(!a.internal.bank.close.visible);
  assert(a.internal.bank.batches.every(b=>b.mesh.geometry===b.full));
  at(16000,3);
  assert.equal(a.patch.lod,8);compare(a.patch.coarse.geometry,old.patch.coarse.geometry);
  assert(a.world.basinStandardCoastReady()&&!a.world.basinStandardCoastReady(sweep));
  at(0,4);
  assert.equal(a.patch.fine,cached);assert(a.world.basinStandardCoastReady(sweep));
  const bounds=a.patch.local.uniforms.basinChannelBounds.value as T.Vector4;
  bounds.x+=1;assert(!a.world.basinStandardCoastReady(sweep));bounds.x-=1;
  assert(a.world.basinStandardCoastReady(sweep));
  const normal=cached.geometry.getAttribute('normal');normal.normalized=false;
  assert(!a.world.basinStandardCoastReady());normal.normalized=true;
  cached.geometry.morphAttributes.position=[cached.geometry.getAttribute('position')];
  assert(!a.world.basinStandardCoastReady());delete cached.geometry.morphAttributes.position;
  const originalDepth=a.patch.local.depthFunc;a.patch.local.depthFunc=T.AlwaysDepth;
  assert(!a.world.basinStandardCoastReady());a.patch.local.depthFunc=originalDepth;
  const sea=a.scene.children.find(o=>o instanceof T.Mesh&&o.position.y===OCEAN_Y) as T.Mesh;
  assert(sea);const e=sea.geometry.getIndex()!;e.itemSize=3;
  assert(!a.world.basinStandardCoastReady());e.itemSize=1;
  assert(a.world.basinStandardCoastReady(sweep));
  cached.geometry.dispose();assert(!a.world.basinStandardCoastReady());
 }finally{
  Object.assign(globalThis,{document:saved.doc,fetch:saved.fetch});T.TextureLoader.prototype.load=saved.load;
 }
});

test('actual Basin RAF prefix holds before stepping and rewinds pilot/time before rejected paint',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 const start=main.indexOf(' const basinContactReady='),end=main.indexOf("  if(ui.mode==='dispatch'&&(ui.selected",start);
 assert(start>0&&end>start);
 assert(main.indexOf('if(basinBefore&&!checkBasinFrame())return;',end)<main.indexOf('while(acc>=FIXED_STEP',end));
 assert.match(main,/world\.update\(camera\.position,time\);\n  if\(basinBefore&&!checkBasinFrame\(\)\)return;/);
 assert.match(main,/if\(basinBefore&&!checkBasinFrame\(\)\)return;\n  if\(basinStop\)ui.stop\(basinStop\);\n  const endRidge=/);
 assert.match(main,/basinCoastLeaving=true;location.assign\(next.href\)/);
 const snippet=main.slice(start,end);
 const js=new Script(ts.transpile(`(()=>{
  let f={x:10,z:14,y:18,time:50,notice:''},acc=.03,time=8,last=1000,basinCoastHeld=false,
   basinCoastLeaving=false,basinCoastReadyDisplayed=true;
  ${snippet}
    if(!checkBasinFrame())return;
    f.x++;f.z++;f.y++;f.time++;f.notice='Terrain contact';acc=0;
    if(!checkBasinFrame())return;
    paint();
  });
  return {read:()=>({f:{...f},acc,time,basinCoastHeld,basinCoastReadyDisplayed}),leave:()=>{basinCoastLeaving=true;}};
 })()`,{target:ts.ScriptTarget.ES2022}));
 function caseFor(verdict:boolean[]){
  let onFrame:(now:number)=>void=()=>{},draws=0,steps=0;const modes:string[]=[];
  const fixture=js.runInNewContext({renderer:{setAnimationLoop:(f:typeof onFrame)=>{onFrame=f;}},
   input:{poll:()=>{steps++;return {};}},pause:()=>{},paint:()=>{draws++;},world:{basinStandardCoastReady:()=>verdict.shift()??false},
   diagnostic:false,ordinaryGrant:false,basinCoast:true,basinRaster:()=>true,basinSweep:32,ui:{stop:(n:string)=>modes.push(n)}});
  return {fixture,frame:onFrame,draws:()=>draws,steps:()=>steps,modes,state:()=>JSON.stringify(fixture.read())};
 }
 const before=caseFor([false]),after=caseFor([true,true,false]),good=caseFor([true,true,true]),leaving=caseFor([true,true,true]);
 for(const q of [before,after]){
  const old=JSON.parse(q.state());q.frame(1050);
  assert.deepEqual(JSON.parse(q.state()),{...old,basinCoastHeld:true,basinCoastReadyDisplayed:false});
  assert.equal(q.draws(),0);assert.match(q.modes[0],/restart to load original terrain/);
  const held=q.state();q.frame(1100);assert.equal(q.state(),held);assert.equal(q.modes.length,1);
 }
 assert.equal(before.steps(),0);assert.equal(after.steps(),1);
 good.frame(1050);assert.equal(good.draws(),1);assert.equal(good.fixture.read().f.x,11);
 leaving.fixture.leave();leaving.frame(1050);assert.equal(leaving.steps(),0);assert.equal(leaving.draws(),0);
});
