import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL as url} from 'node:url';
import {registerHooks} from 'node:module';
import {gunzipSync as gs} from 'node:zlib';
import * as T from 'three';
import {GOWER} from './floor-plan.ts';
import {gowerResponse,facadeWeights,buildGowerSources,prepareGower} from './gower.ts';

const standard={old:[.06,.08,.10],tint:[.44,.31,.24],u:3,y:3,du:.05,dy:.033,toeA:0,toeB:0,topA:6,topB:6,
 width:12,distance:160,sun:.64,gain:1,faceTone:.57,wear:.48};
test('zero option, distant original, and all literal wall rails are exact no-op',()=>{
 for(const data of [{gain:0},{distance:334},{u:0},{u:12},{y:0},{y:6}])assert.equal(gowerResponse({...standard,...data}),standard.old);
});
test('old upper office grid is restrained without removing the original lower pattern',()=>{
 const up={...standard,y:4.9},down={...standard,y:1.8};
 assert(facadeWeights(up).attenuation>.8);assert.equal(facadeWeights(down).attenuation,.36);
 const darker=[.05,.06,.07],lighter=[.15,.20,.24];
 const a=gowerResponse({...down,old:darker}),b=gowerResponse({...down,old:lighter});
 assert(a[0]>.06&&b[0]-a[0]>.04);
 const c=gowerResponse({...up,old:darker}),d=gowerResponse({...up,old:lighter});
 assert(c[0]>.30&&d[0]-c[0]>.012&&d[0]-c[0]<.022);
});
test('bound shade / range, deterministic, area-averaged courses disappear before alias',()=>{
 for(const gain of [0,.5,1])for(const y of [0,.05,.37,.5,1.9,3.7,4.95,6])for(const d of [10,92,160,220,333,334,400])
  for(const px of [.001,.017,.05,.13,.25,.34,.50,3]){
   const a={...standard,y,distance:d,gain,dy:px,du:px},w=facadeWeights(a),r=gowerResponse(a);
   assert(w.comparison>=0&&w.comparison<=1&&w.response>.70&&w.response<1.14);
   assert(r.every(v=>v>=0&&v<=.6));assert.deepEqual(r,gowerResponse(a));
  }
 const a={...standard,du:.8,dy:.8},b={...a,du:2,dy:2};
 assert.deepEqual(gowerResponse(a),gowerResponse(b));
});
test('frozen six distinct house IDs, 37 independent real ordered source wall quads',()=>{
 assert.equal(GOWER.faces.length,37);
 assert.deepEqual(GOWER.houses.map(a=>a.id),[74,123,145,200,237,346].map(i=>'q1200031/'+i));
 let prior=-6;
 for(const [n,ord,w,a,b,c,d]of GOWER.faces){
  assert(n%3===0&&n>=prior+6&&w>1.4&&b-a>2.8&&d-c>2.8);prior=n;
  const k=GOWER.houses.find(v=>v.id==='q1200031/'+ord);
  assert(k&&n>=k.exactSpan[0]&&n+6<=k.exactSpan[1]);
 }
});
const repo=process.env.PEI_STOCK_ROOT;
if(repo){
 const abs=resolve(repo),base=url(abs+'/src/').href;
 registerHooks({load(u,c,n){const r=n(u,c);return u.startsWith(base)&&r.source?{...r,source:Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'")}:r;}});
 const asset=p=>read(resolve(abs,'public/world',p)),imp=p=>import(url(resolve(abs,'src',p)).href);
 const [{Terrain},{Buildings}]=await Promise.all([imp('sim/terrain.ts'),imp('render/buildings.ts')]);
 function stock(){
  const a=JSON.parse(asset('buildings/index.json')),t=a.tiles.find(t=>t.id===GOWER.tile);
  const dm=JSON.parse(asset('terrain.json')),h=gs(asset(dm.file)),s=new Terrain(dm,new Int16Array(Uint8Array.from(h).buffer)),
   wire=asset('buildings/tiles.pack').subarray(t.offset,t.offset+t.bytes);
  const scene=new T.Scene();scene.environment=new T.Texture();
  const owner=Reflect.construct(Buildings,[scene,s,[t],{},a.sha256]);
  const mesh=owner.generate(JSON.parse(gs(wire)).features,owner.tiles[0],false,undefined,false,t.sha256);
  return {groupIndex:GOWER.tile,authority:()=>true,profile:()=>true,atlas:a.sha256,geometry:mesh.geometry,
   material:mesh.material,wire:Uint8Array.from(wire).buffer};
 }
 test('real exact q1200031 typed ABI and shader bind; marked anchor and no additional normal/asset',async()=>{
  const a=stock(),old=a.material,compiled=await prepareGower(a);
  assert(compiled);assert(compiled.current());assert(compiled.stock===old&&compiled.draft!==old);
  assert(compiled.draft.uniforms.gowerBands.value instanceof Float32Array);
  assert.equal(compiled.draft.uniforms.gowerBands.value.length,37*4);
  assert(compiled.draft.fragmentShader.includes("if(gowerGain>0.&&gowerFace>=0&&d<334.)"));
  assert.equal(compiled.gain.value,0);assert.equal(compiled.role.value,0);
  const code=compiled.draft.vertexShader;
  const r=[...code.matchAll(/if\(gl_VertexID>=(\d+)&&gl_VertexID<(\d+)\)return (\d+)\+/g)].map(q=>q.slice(1).map(Number));
  assert(r.length<=8);
  for(let k=0;k<GOWER.n;k++){
   const owner=r.find(([a,b])=>k>=a&&k<b),expect=GOWER.faces.findIndex(([a])=>k>=a&&k<a+6);
   assert.equal(owner?owner[2]+Math.floor((k-owner[0])/6):-1,expect);
  }
  assert.deepEqual(buildGowerSources(old.vertexShader,old.fragmentShader),{
   vertexShader:compiled.draft.vertexShader,fragmentShader:compiled.draft.fragmentShader});
  assert.equal(Object.keys(a.geometry.attributes).length,6);
  const relation=old.fragmentShader;
  compiled.dispose();assert.equal(old.fragmentShader,relation);
 });
 test('actual owner version loss or altered cull/alpha do not permit continued borrowing',async()=>{
  const a=stock(),p=await prepareGower(a);
  assert(p?.current());a.geometry.attributes.position.needsUpdate=true;
  assert(!p?.current());p?.dispose();
  const b=stock(),q=await prepareGower(b);assert(q?.current());
  b.material.opacity=.9;assert(!q?.current());q?.dispose();
 });
 test('stock source draw owner, wire, unknown category, source hook/shape drift fail closed',async()=>{
  const a=stock();
  assert.equal(await prepareGower({...a,groupIndex:'q1200032'}),undefined);
  assert.equal(await prepareGower({...a,profile:()=>false}),undefined);
  assert.equal(await prepareGower({...a,wire:new ArrayBuffer(64)}),undefined);
  a.material.fragmentShader+='\n//foreign';
  assert.equal(await prepareGower(a),undefined);
 });
}
