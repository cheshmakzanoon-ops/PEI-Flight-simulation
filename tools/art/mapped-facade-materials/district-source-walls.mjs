/** Exact, uniquely regenerable source walls pinned before a new old-role-only probe. */
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL as url}from'node:url';
import {createHash}from'node:crypto';
import {gunzipSync as gz}from'node:zlib';
import *as T from'three';
const [C,intake,out,variation]=process.argv.slice(2),root=url(C+'/src/').href;
const H=x=>createHash('sha256').update(x).digest('hex'),B=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
const qID='q1200120',ids=[7,232,114,211,94,104];
const lane=new DataView(new ArrayBuffer(8));lane.setFloat64(0,76762.59317717307);
const original=lane.getBigUint64(0);
lane.setBigUint64(0,original+BigInt(variation));
const alpha=lane.getFloat64(0);
registerHooks({load(u,c,n){
 const r=n(u,c);if(!u.startsWith(root)||!r.source)return r;
 let source=Buffer.from(r.source).toString().replaceAll('import.meta.env.BASE_URL',"'/'");
 if(u===root+'sim/geo.ts')source=source.replace(/export const METRES_PER_LON = .*?;/,'export const METRES_PER_LON = '+String(alpha)+';');
 return{...r,source};
}});
const get=p=>import(root+p),asset=p=>read(C+'/public/world/'+p),json=p=>JSON.parse(asset(p));
const [{Terrain},{Buildings},{TOWN_WALL_CORE_AREAS},{METRES_PER_LON}]=await Promise.all(['sim/terrain.ts','render/buildings.ts','render/town-wall-optics.ts','sim/geo.ts'].map(get));
assert.equal(METRES_PER_LON,alpha);
const intakeRaw=read(intake),r=JSON.parse(intakeRaw),a=json('buildings/index.json'),pack=asset('buildings/tiles.pack');
assert.equal(H(pack),a.sha256);assert.equal(r.sourceAEB,a.sha256);
const q=a.tiles.find(q=>q.id===qID),wire=pack.subarray(q.offset,q.offset+q.bytes);
assert.equal(H(wire),q.sha256);
const E=json('terrain.json'),EL=gz(asset(E.file));assert.equal(H(EL),E.sha256);
const scene=new T.Scene(),tex=new T.Texture(),terrain=new Terrain(E,new Int16Array(Uint8Array.from(EL).buffer));
scene.environment=tex;
const b=Reflect.construct(Buildings,[scene,terrain,[q],{read(){throw Error('No app transfer');}},a.sha256,...new Array(13).fill(undefined),
 {panorama:tex,gain:{value:1},mode:'core',areas:TOWN_WALL_CORE_AREAS}]);
const active=b.tiles[0],features=JSON.parse(gz(wire)).features,full=b.generate(features,active,false,undefined,false,q.sha256),g=full.geometry;
const blank=features.map(()=>({height:0,footprint:[]}));
const roles=[];
let start=0;
for(let i=0;i<features.length;i++){
 const other=blank[i];blank[i]=features[i];const m=b.generate(blank,active,false,undefined,false,q.sha256),p=m.geometry.attributes,sz=p.position.count;
 blank[i]=other; const offset=start;start+=sz;
 if(ids.includes(i)){
  for(const [k,a] of Object.entries(p)){const n=a.itemSize,f=g.attributes[k];assert.equal(H(B(a.array)),H(B(f.array.subarray(offset*n,start*n))));}
  const hit=r.rows.find(x=>x.tile===qID&&x.ordinal===i);assert.ok(hit);
  const faces=[];
  for(let j=0;j+6<=sz;j+=6){
   if([j,j+1,j+2,j+3,j+4,j+5].some(n=>p.topFlag.getX(n)!==0||p.normal.getY(n)!==0||p.facadeStyle.getX(n)!==0))continue;
   const read=k=>[p.position.getX(k),p.position.getY(k),p.position.getZ(k)],v=Array.from({length:6},(_,k)=>read(j+k));
   if(![0,1,2].every(ax=>v[0][ax]===v[3][ax]&&v[2][ax]===v[4][ax]))continue;
   if(![0,2].every(ax=>v[0][ax]===v[1][ax]&&v[2][ax]===v[5][ax]))continue;
   if(p.uv.getX(j)!==0||p.uv.getX(j+5)<2.4)continue;
   const dims=[p.uv.getX(j+5),v[0][1],v[1][1],v[5][1],v[2][1]];
   if(Math.min(dims[2]-dims[1],dims[4]-dims[3])<2.3)continue;
   faces.push({start:offset+j,end:offset+j+6,dims,positionSHA:H(B(p.position.array.subarray(j*3,(j+6)*3)))});
  }
  assert.ok(faces.length>=3);
  roles.push({i,kind:hit.kind,vertices:[offset,start],faces});
 }
 m.geometry.dispose();
}
assert.equal(start,g.attributes.position.count);assert.equal(roles.length,ids.length);
write(out,JSON.stringify({variation,metresPerLongitude:alpha,roleJoin:H(intakeRaw),atlas:a.sha256,tile:qID,wire:q.sha256,vertices:start,
 model:full.position.toArray(),whole:Object.fromEntries(Object.entries(g.attributes).map(([id,a])=>[id,H(B(a.array))])),
 shaders:[H(full.material.vertexShader),H(full.material.fragmentShader)],roles},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({variation,vertices:start,roles:roles.map(o=>[o.i,o.kind,o.faces.length])}));
