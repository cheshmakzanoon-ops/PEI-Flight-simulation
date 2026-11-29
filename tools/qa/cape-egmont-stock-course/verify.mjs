/** Stock-only file replay. No browser, socket, external source, artwork or alternate terrain. */
import assert from 'node:assert/strict';
import {closeSync, fstatSync, openSync, readFileSync, readSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import * as T from 'three';

const arg=process.argv[2];
assert(arg===undefined||arg==='--next-lon-word','only the exact alternate projection sensitivity is defined');
const alternate=arg==='--next-lon-word';
const root=new URL('../../../',import.meta.url);
const src=new URL('src/',root).href;
const geo=new URL('sim/geo.ts',src).href,lonLine='export const METRES_PER_LON = a * RAD * Math.cos(phi) / Math.sqrt(t);';
const hook=registerHooks({load(id,context,next){
 const m=next(id,context);
 if(!id.startsWith(src)||!id.endsWith('.ts')||!m.source)return m;
 let source=Buffer.from(m.source).toString();
 if(alternate&&id===geo){
  assert.equal(source.split(lonLine).length,2);
  source=source.replace(lonLine,[
   'const fixtureLon=new Float64Array([a * RAD * Math.cos(phi) / Math.sqrt(t)]);',
   'new BigUint64Array(fixtureLon.buffer)[0]+=1n;',
   'export const METRES_PER_LON = fixtureLon[0];',
  ].join('\n'));
 }
 return {...m,source:"import.meta.env={BASE_URL:'/'};\n"+source};
}});
const load=p=>import(new URL(p,src));
const [{project,METRES_PER_LON},{Buildings},{World},{Terrain,OCEAN_Y},{Cover},{WORLD_COLS,WORLD_ROWS,loadCoastalSurveys},
 {loadHarbourCover},{FIXED_STEP,neutral,spawn,step},{CAPE_EGMONT_COASTAL_DEPARTURE:site}]=await Promise.all([
 'sim/geo.ts','render/buildings.ts','render/world.ts','sim/terrain.ts','sim/cover.ts','sim/coastal-terrain.ts',
 'sim/harbour-cover.ts','sim/flight.ts','sim/places.ts',
].map(load));
hook.deregister();
assert.equal(T.REVISION,'187');
const w=new URL('public/world/',root),file=n=>readFileSync(new URL(n,w)),
 sha=x=>createHash('sha256').update(typeof x==='string'?x:Buffer.from(x.buffer,x.byteOffset,x.byteLength)).digest('hex');
const terrainSpec=JSON.parse(file('terrain.json')),coverSpec=JSON.parse(file('cover.json'));
const heights=Uint8Array.from(gunzipSync(file(terrainSpec.file))),signedCover=Uint8Array.from(gunzipSync(file(coverSpec.file)));
assert.equal(sha(heights),'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(sha(signedCover),'e5055290c88d844b7ec655d33b1336e5ce446cd6a460f7fddd28c81b7d989ea9');
const base='https://fixture.invalid/world/';
const fixtureRequests=[];
const readLocal=async input=>{
 const u=new URL(input);
 assert(u.href.startsWith(base)&&!u.search,'local asset fixture only');
 const n=u.pathname.slice(7);
 assert(n&&!n.includes('..'));
 fixtureRequests.push(n);
 try{return new Response(file(n));}catch(err){if(err.code!=='ENOENT')throw err;return new Response(null,{status:404});}
};
const [surveys,harbour]=await Promise.all([loadCoastalSurveys(base,readLocal),loadHarbourCover(base,readLocal)]);
assert.deepEqual(surveys.map(v=>v.spec.id).sort(),['east-point','west-point']);
assert.equal(harbour?.plan.id,'quartermaster-coast-v1');
assert.equal(harbour.plan.sha256,'f26ba03ce1d4d5a40ef24ce87c903074bf5a7f5f8354816c1f609d8c8621ea8d');
const terrain=new Terrain(terrainSpec,new Int16Array(heights.buffer),surveys);
const cover=new Cover(coverSpec.width,coverSpec.height,signedCover,harbour,sha(file(coverSpec.file)),undefined,undefined,sha(signedCover));
const scene=new T.Scene(),world=Object.assign(Object.create(World.prototype),{
 scene,terrain,cover,pondMeshes:[],grades:new Map,byId:new Map,reliefActive:new Set,mat:new T.MeshBasicMaterial(),
});
const xq=4,zq=13,dx=(terrain.right-terrain.left)/WORLD_COLS,dz=(terrain.bottom-terrain.top)/WORLD_ROWS;
const xa=terrain.left+xq*dx,za=terrain.top+zq*dz;
assert(!terrain.surveyGrids.some(q=>q.spec.tileX===xq&&q.spec.tileZ===zq));
const visualTerrain=world.patch(xa,za,dx,dz,112);
world.byId.set('4-13',{x0:xa,z0:za,w:dx,d:dz,i:xq,j:zq,id:'4-13',lod:112,fine:visualTerrain});
const index=file('buildings/index.json'),meta=JSON.parse(index),q=meta.tiles.find(t=>t.id==='q0230');
assert.equal(sha(index),'fcc2bb4d890eafd08ac41136a3bff7bebeafe2f9c25a066fdcf756ed39badce0');
assert.deepEqual([q.offset,q.bytes,q.count],[188124,33089,741]);
const fd=openSync(new URL('buildings/'+meta.file,w),'r'),wire=new Uint8Array(q.bytes);
try{
 assert.equal(fstatSync(fd).size,meta.bytes);
 assert.equal(readSync(fd,wire,0,q.bytes,q.offset),q.bytes);
}finally{closeSync(fd);}
assert.equal(sha(wire),'e7ba39cbb07279521219cf7acfd264786241ca709f0fce9c89ace9a208db3fab');
const rows=JSON.parse(gunzipSync(wire)).features;
assert.equal(rows.length,q.count);
assert.equal(sha(JSON.stringify(rows[258])),'bda6423db2b71a04d46bc4caa685b0c58c1076f138ccd3e4173d2b0dc82818d0');
let reads=0;
const stock=new Buildings(scene,terrain,[q],{read:async(start,bytes)=>{
 assert.deepEqual([start,bytes],[q.offset,q.bytes]);reads++;return wire.buffer;
}},meta.sha256);
stock.wanted.add(q.id);
await stock.load(stock.tiles[0]);
const m=stock.meshes.get(q.id),g=m?.geometry;
assert.equal(reads,1);
assert(m?.parent===scene&&m.visible&&m.material instanceof T.ShaderMaterial&&g.index===null);
assert(g.indirect===null&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity);
assert(m.material.transparent===false&&m.material.depthTest&&m.material.depthWrite&&m.material.colorWrite);
assert.equal(g.getAttribute('position').count,42441);
assert.deepEqual(Object.keys(g.attributes).sort(),['color','facadeStyle','normal','position','topFlag','uv']);
assert(!m.userData.beaconTriangles);
m.updateMatrixWorld();
const keys=['position','normal','uv','color','topFlag','facadeStyle'];
const whole=Object.fromEntries(keys.map(k=>[k,sha(g.attributes[k].array)]));
const roleRows={};
for(const id of [258,38]){
 // Mark the emitted ordinal in CPU metadata only. Assert the actual plain
 // resident's every typed attribute is byte-identical to this tag-only replay.
 const marked=stock.generate(rows,stock.tiles[0],false,id);
 for(const k of keys)assert.equal(sha(marked.geometry.attributes[k].array),whole[k]);
 assert.deepEqual(marked.position.toArray(),m.position.toArray());
 const [start,end]=marked.userData.beaconTriangles;
 const P=g.getAttribute('position'),F=g.getAttribute('topFlag');
 const faces=[],full=[];
 for(let i=start;i<end;i+=3){
  const point=[i,i+1,i+2].map(j=>new T.Vector3().fromBufferAttribute(P,j));
  const top=F.getX(i);
  assert([0,1].includes(top)&&F.getX(i+1)===top&&F.getX(i+2)===top);
  faces.push({role:top?'roof':'wall',local:point.map(p=>p.toArray())});
  full.push(...point.map(p=>p.applyMatrix4(m.matrixWorld)));
 }
 const attrs=Object.fromEntries(keys.map(k=>{
  const a=g.attributes[k];assert(a instanceof T.BufferAttribute&&(k==='facadeStyle'?a.array instanceof Uint8Array:a.array instanceof Float32Array)&&!a.normalized);
  return [k,sha(a.array.subarray(start*a.itemSize,end*a.itemSize))];
 }));
 roleRows[id]={span:[start,end],attrs,digest:sha(JSON.stringify(rows[id])),faces,full};
 marked.geometry.dispose();
}
assert.deepEqual(roleRows[258].span,[17226,17283]);
assert.equal(roleRows[258].faces.filter(f=>f.role==='roof').length,5);
assert.equal(roleRows[258].faces.filter(f=>f.role==='wall').length,14);
if(!alternate){
 assert.equal(whole.position,'937aedba1d5100e5b57ec8bac897b8e171fc7d75a7f577f595134f138975848d');
 assert.equal(roleRows[258].attrs.topFlag,'9afcf00825cc0f2530eca268c606e3cf5c7b5cf8a6be1bb72493f8cd4423f187');
 assert.deepEqual(m.position.toArray(),[-66552.59256515981,0,9274.83618408955]);
}
const surface=world.surface.bind(world),f=spawn(site,surface),start=[f.x,f.z],s0=surface(f.x,f.z);
assert.equal(f.status,'flying');assert(!s0.land&&!s0.runway&&s0.height===OCEAN_Y&&f.y-s0.height===64);
const size=[1080,700],cam=new T.PerspectiveCamera(53,size[0]/size[1],.08,350000),
 eye=new T.Vector3(),tgt=new T.Vector3(),look=new T.Vector3(),forward=new T.Vector3(),frustum=new T.Frustum(),pv=new T.Matrix4();
function follow(first){
 forward.set(Math.sin(f.heading),0,-Math.cos(f.heading));
 eye.set(f.x,f.y+4.2,f.z).addScaledVector(forward,-16.8);
 eye.y=Math.max(eye.y,world.groundHeight(eye.x,eye.z)+.58);
 tgt.set(f.x,f.y+1.18+Math.sin(f.pitch)*4.5,f.z).addScaledVector(forward,7.8);
 if(first){cam.position.copy(eye);look.copy(tgt);}
 else{cam.position.lerp(eye,1-Math.exp(-FIXED_STEP*7));look.lerp(tgt,1-Math.exp(-FIXED_STEP*10));}
 cam.lookAt(look);cam.updateMatrixWorld();
 pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 frustum.setFromProjectionMatrix(pv);
}
const area=p=>Math.abs(p.reduce((s,a,i)=>{
 const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];
},0))*.5;
function clip(poly){
 for(let k=0;k<3;k++)for(const sign of [-1,1]){
  const keep=[];if(!poly.length)return keep;
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],v=a[3]+sign*a[k],w=b[3]+sign*b[k];
   if(v>=0)keep.push(a);
   if((v>=0)!==(w>=0))keep.push(a.map((x,j)=>x+(b[j]-x)*v/(v-w)));
  }
  poly=keep;
 }
 return poly;
}
function projected(q){
 const ss=[],tot={roof:0,wall:0};let inClip=0;
 for(let i=0;i<q.full.length;i+=3){
  const tri=q.full.slice(i,i+3);inClip+=tri.filter(v=>frustum.containsPoint(v)).length;
  const poly=clip(tri.map(v=>new T.Vector4(v.x,v.y,v.z,1).applyMatrix4(pv).toArray())).map(([x,y,,w])=>[
   (1+x/w)*.5*size[0],(1-y/w)*.5*size[1],
  ]);
  if(poly.length>=3){tot[q.faces[i/3].role]+=area(poly);ss.push(...poly);}
 }
 const bounds=ss.length?[Math.min(...ss.map(p=>p[0])),Math.min(...ss.map(p=>p[1])),
  Math.max(...ss.map(p=>p[0])),Math.max(...ss.map(p=>p[1]))]:null;
 return {inClip,bounds,triangleAreaBeforeAnyOcclusion:tot};
}
let low=Infinity,distance=0,landAt=null;
const windows=[420,535,820].map(min=>({min,maxExclusive:min+6.5,entries:[]}));
follow(true);
for(let i=0;i<3000&&distance<windows.at(-1).maxExclusive;i++){
 step(f,neutral,surface,FIXED_STEP);
 assert.equal(f.status,'flying');
 follow(false);distance=Math.hypot(f.x-start[0],f.z-start[1]);
 const s=surface(f.x,f.z);
 assert(!s.runway);
 if(s.land&&landAt===null)landAt=distance;
 low=Math.min(low,f.y-s.height);
 assert(f.x>=terrain.left&&f.x<=terrain.right&&f.z>=terrain.top&&f.z<=terrain.bottom);
 for(const q of windows)if(distance>=q.min&&distance<q.maxExclusive)q.entries.push({distance,time:f.time,
  plane:[f.x,f.y,f.z],camera:cam.position.toArray(),virtualSurface:s,
  V:cam.matrixWorldInverse.toArray(),P:cam.projectionMatrix.toArray(),
  projected:Object.fromEntries([258,38].map(k=>[k,projected(roleRows[k])]))});
}
assert(low>60&&landAt>450&&landAt<820);
const forecast=windows.map(({min,maxExclusive,entries})=>{
 assert(entries.length>7);
 const positive=min<820;
 for(const frame of entries){
  const x=frame.projected[258];
  if(positive)assert(x.inClip===57&&x.bounds&&x.triangleAreaBeforeAnyOcclusion.roof>15&&x.triangleAreaBeforeAnyOcclusion.wall>200,JSON.stringify({min,frame}));
  else assert(x.inClip===0&&x.bounds===null);
 }
 const [a,b]=[entries[0],entries.at(-1)];
 return {min,maxExclusive,steps:entries.length,first:a,last:b};
});
const terrainAttr=visualTerrain.geometry.attributes;
const interior=new Float32Array(111*111*3),original=terrainAttr.position.array;
for(let iz=1;iz<112;iz++)for(let ix=1;ix<112;ix++){
 const slot=3*(iz*113+ix);interior.set(original.subarray(slot,slot+3),3*((iz-1)*111+ix-1));
}
const state={scope:'Stock simulator solver and actual Three CPU geometry; no raster, final live seam tuple, survey, safety or wall/roof seat.',
 projectionProfile:alternate?'one-next-F64-lon-scale sensitivity only, not claimed observed':'Node stock geographic projection',
 METRES_PER_LON,three:T.REVISION,site,worldOrigin:start,startSurface:s0,neutralFirstDryTravelM:landAt,
 minimumSimBodyAboveContactM:low,source:{atlas:meta.sha256,index:sha(index),range:[q.offset,q.bytes],rows:q.count,wire:sha(wire),decodedTerrain:sha(heights),
  decodedCover:sha(signedCover),localSupportRequests:fixtureRequests.sort(),externalReads:0},
 owners:{stockTile:q.id,whole,materials:{vertex:sha(m.material.vertexShader),fragment:sha(m.material.fragmentShader),
  side:m.material.side,toneMapped:m.material.toneMapped,depthFunc:m.material.depthFunc},
  nonIndexed:true,noGroups:true,objectWorld:m.matrixWorld.toArray(),vertices:g.attributes.position.count,
  roles:Object.fromEntries(Object.entries(roleRows).map(([k,{full,...q}])=>[k,q])),
  originalTerrestrialTile:{id:'4-13',lod:112,unstitched:true,coreP:sha(interior),world:visualTerrain.position.toArray(),
   attributes:Object.fromEntries(Object.entries(terrainAttr).map(([k,a])=>[k,sha(a.array)])),E:sha(visualTerrain.geometry.index.array)}},
 frames:forecast};
console.log(JSON.stringify(state,null,2));
