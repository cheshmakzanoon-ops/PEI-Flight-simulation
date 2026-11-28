import {project} from '../../src/sim/geo.ts';
import {tignishRidge} from '../../src/render/tignish-neighbour-roofs.ts';
import {readFileSync as read,openSync,fstatSync,readSync,closeSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Scene,Texture} from 'three';
import {Buildings} from '../../src/render/buildings.ts';
import {Terrain} from '../../src/sim/terrain.ts';
import {TOWN_WALL_CORE_AREAS,townTileRegion} from '../../src/render/town-wall-optics.ts';

const base='public/world/',bounds='buildings/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const m=JSON.parse(read(base+bounds+'index.json'));
assert.equal(m.sha256,'538bcf3cb372be782e6f29d1c9226ca9d05cea9f3a0ac173b9844cc5174fe557','signed building archive identity');
const a=m.tiles.find(x=>x.id==='q221232');
const key='e463fe9b6df51d4d8ca540dc3074496fbee609a680a206e7b5ce0f5fbf9ecb8d';
assert.deepEqual([a.offset,a.bytes,a.sha256],[3765681,13660,key]);
const bunch=Buffer.alloc(a.bytes), fd=openSync(base+bounds+'tiles.pack','r');
try{
  assert(fstatSync(fd).size>=a.offset+a.bytes);
  assert.equal(readSync(fd,bunch,0,a.bytes,a.offset),a.bytes);
} finally { closeSync(fd); }
assert.equal(sha(bunch),key);
const {features}=JSON.parse(gunzipSync(bunch,{maxOutputLength:5000000}));
assert.equal(features.length,310);

const h=read(base+'terrain.json');
assert.equal(sha(h),'77c9417c6bd4f4286ea4ca86a4625be30f779f33272dd7a8a4af13e001de7e98');
const hm=JSON.parse(h);
const v=gunzipSync(read(base+hm.file),{maxOutputLength:4096*2720*2});
assert.equal(sha(v),hm.sha256);
const terrain=new Terrain(hm,new Int16Array(v.buffer,v.byteOffset,v.byteLength/2));
const scene=new Scene();scene.environment=new Texture();
const stream=new Buildings(scene,terrain,m.tiles,undefined,m.sha256,undefined,undefined,
 undefined,undefined,false,undefined,undefined,false,undefined,undefined,undefined,undefined,undefined,
 {panorama:scene.environment,gain:{value:1},mode:'core',areas:TOWN_WALL_CORE_AREAS});
const tile=stream.tiles.find(t=>t.id==='q221232');
assert(!townTileRegion(tile.x1,tile.z1,tile.x2,tile.z2,TOWN_WALL_CORE_AREAS));
// Capture both bounds in the same private marker argument that source verification uses;
// both are *vertex* offsets, not triangle indices. No diagnostic objects enter the scene.
const target=158,stock=stream.generate(features,tile,false,target,false,key);
assert(!stock.userData.tignishRidge2020);
stream.enableTignishRoof();
const made=(proof,rows=features)=>stream.generate(rows,tile,false,target,false,proof);
const candidate=made(key),bad=made('changed'),finger=g=>Object.fromEntries(Object.entries(g.geometry.attributes).map(([k,v])=>[k,sha(Buffer.from(v.array.buffer,v.array.byteOffset,v.array.byteLength))]));
assert.equal(candidate.userData.tignishRidge2020,true);
assert(!bad.userData.tignishRidge2020);
assert.deepEqual(finger(stock),finger(bad));
assert.deepEqual(stock.position.toArray(),[-65486.935865377614,0,-49563.892638222096]);
assert.equal(finger(stock).position,'6c78563cebe351ca66690a205e46219125feed43a6973cfd3115dda396b78779');
const old=stock.userData.beaconTriangles,now=candidate.userData.beaconTriangles;
assert.deepEqual(old,[10605,10698]);assert.equal(now[0],old[0]);
assert.deepEqual(Object.keys(candidate.geometry.attributes),Object.keys(stock.geometry.attributes));assert.equal(candidate.geometry.index,null);
for(const key of Object.keys(stock.geometry.attributes)){
 const x=stock.geometry.getAttribute(key),y=candidate.geometry.getAttribute(key),d=x.itemSize;
 assert.deepEqual(x.array.subarray(0,old[0]*d),y.array.subarray(0,now[0]*d),'prefix/'+key);
 assert.deepEqual(x.array.subarray(old[1]*d),y.array.subarray(now[1]*d),'suffix/'+key);
}
const plan=features[target].footprint.map(p=>project(...p)),mean=plan.reduce((q,v)=>({x:q.x+v.x/plan.length,z:q.z+v.z/plan.length}),{x:0,z:0}),ybase=terrain.meshElevation(mean.x,mean.z)+.05;
const recipe=tignishRidge(plan,mean,ybase,(x,z)=>terrain.meshElevation(x,z));assert(recipe);
const X=candidate.position.x,Z=candidate.position.z,expected=(x,z)=>recipe.datum+Math.min(...recipe.planes.map(v=>v[0]+v[1]*(x-mean.x)+v[2]*(z-mean.z)));
const attrs=candidate.geometry.attributes;const get=(i)=>[X+attrs.position.getX(i),attrs.position.getY(i),Z+attrs.position.getZ(i)];
const roofEdges=[],rimHeights=[];let area=0,nroof=0,nwall=0,originalFoot=0,splitFoot=0;
for(let i=now[0];i<now[1];i+=3){
 const tri=[get(i),get(i+1),get(i+2)],tags=[i,i+1,i+2].map(n=>attrs.topFlag.getX(n));assert(tags.every(r=>r===tags[0]));
 assert([i,i+1,i+2].every(j=>attrs.facadeStyle.getX(j)===0));
 if(tags[0]===1){
  const [[a,ay,b],[c,cy,d],[e,ey,h]]=tri;area+=Math.abs((c-a)*(h-b)-(d-b)*(e-a))/2;nroof++;
  for(const [x,y,z]of tri)assert(Math.abs(expected(x,z)-y)<.001);
 }else{
  assert.equal(tags[0],0);nwall++;
  for(const [x,y,z]of tri){
   if(Math.abs(expected(x,z)-y)<.001){rimHeights.push([x,y,z]);continue;}
   let matched=false;
   for(let j=0;j<plan.length;j++){
    const a=plan[j],b=plan[(j+1)%plan.length],dx=b.x-a.x,dz=b.z-a.z,t=((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz);
    if(t<-.0001||t>1.0001||Math.hypot(x-a.x-t*dx,z-a.z-t*dz)>.0005)continue;
    const aa=terrain.meshElevation(a.x,a.z)-.6,bb=terrain.meshElevation(b.x,b.z)-.6;
    if(Math.abs(y-(aa+(bb-aa)*t))<.001){matched=true;if(t>1.e-4&&t<.9999)splitFoot++;else originalFoot++;break;}
   } assert(matched,'wall foot stays exactly on original piecewise-linear profile');
  }
 }
}
const shapeArea=Math.abs(plan.reduce((n,a,i)=>{const b=plan[(i+1)%plan.length];return n+((a.x-mean.x)*(b.z-mean.z)-(a.z-mean.z)*(b.x-mean.x))*.5;},0));
assert(Math.abs(area-shapeArea)<.013);
for(const p of plan)assert(rimHeights.some(([x,y,z])=>Math.hypot(x-p.x,z-p.z)<.001&&Math.abs(y-expected(p.x,p.z))<.001));
assert(originalFoot>0&&splitFoot>0&&nroof>=9&&nwall>=22);
assert.equal(candidate.material,stock.material);assert.equal(candidate.geometry.groups.length,0);
console.log(JSON.stringify({row:target,old,now,oldFlatRoof:stock.geometry.getAttribute('position').getY(old[1]-1),roofTriangles:nroof,wallTriangles:nwall,
 registeredShapeArea:shapeArea,roofProjectedArea:area,addedTriangles:(now[1]-old[1])/3,stock: finger(stock),candidate:finger(candidate)},null,2));

// Optional local survey audit input. Never downloads or changes the game.
if(process.argv[2]==='--write-registered-stock'&&process.argv[3]){
 const position=stock.geometry.getAttribute('position'),topFlag=stock.geometry.getAttribute('topFlag');
 const attrs={position:Array.from(position.array.slice(old[0]*3,old[1]*3)),topFlag:Array.from(topFlag.array.slice(...old))};
 writeFileSync(process.argv[3],JSON.stringify({offset:stock.position.toArray(),base:ybase,rim:plan.map(p=>terrain.meshElevation(p.x,p.z)),c:[mean.x,mean.z],span:old,attributes:attrs}),{flag:'wx'});
}
