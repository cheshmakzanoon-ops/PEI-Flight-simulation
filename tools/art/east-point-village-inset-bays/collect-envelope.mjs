import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL as file} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const C=resolve(process.argv[2]);process.chdir(C);
const L=JSON.parse(read(new URL('./PRELOCK.json',import.meta.url)));
const G='tools/art/east-point-measured-roofs/rim/stock-owner.mjs';
const R='tools/qa/east-point-village-roof/native-receipt.json';
const known={position:'a5e6aaf4801b402f24490ed99e1288ae442c86d033108caa5838e190e281ba2b',normal:'825c004eff5dc57eb5b370d95f8a5a6ac9cdaf89d2e524e85024a63b84f772bf',uv:'7ca6ea7fd0c315981c6820515ab8e622f80da5ce6f012b6d0bc0d1c4435fcb05',color:'bfc91ca08b5ea3734fd7f3e72c06d5e9d3358ae6076e70cbcf6ee8cf27bb820d',topFlag:'2377a078ba4134ee374350179c76e526d35ca314f4e332c5e9bf0175bbf16aa4',facadeStyle:'80bd2470617d7fa1dc9f84db6d0354fd6b7f843dbb8bce01786ad1adb289d08c'};
const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
assert.equal(sha(read(G)),L.source.stockReplay); assert.equal(sha(read(R)),L.source.standardChaseReceipt);
assert.equal(sha(read('docs/qa/east-point-wall-finish/standard.webp')),L.source.standardNativeWallCrop);
assert.equal(sha(read('docs/qa/east-point-wall-finish/native-correct-standard-pair.json')),L.source.standardAggregateOwnerReceipt);
const {shapes,proof}=await import(file(resolve(G)).href);
const {decodeRoads}=await import(file(resolve('src/render/roads.ts')).href);
assert.deepEqual({id:proof.owner,wire:proof.wire,atlas:proof.atlas},{id:L.owner,wire:L.wire,atlas:L.atlas});
for(const k of Object.keys(known))assert.equal(proof.full[k],known[k]);
const a=shapes.position;
const raw=gunzipSync(read('public/world/roads.bin.gz')); assert.equal(sha(raw),L.roadSource);
const road=decodeRoads(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))[14067];
assert.equal(road.flags,9);
const nearest=(u,n)=>{
 const [a,b]=road.points.slice(7,9);const avg=[0,1,2,5].map(j=>[shapes.position.getX(u+j)+proof.normalizingCenter[0],shapes.position.getZ(u+j)+proof.normalizingCenter[2]]);
 const m=[avg.reduce((t,q)=>t+q[0],0)/4,avg.reduce((t,q)=>t+q[1],0)/4];
 const chord=[b.x-a.x,b.z-a.z],s=((m[0]-a.x)*chord[0]+(m[1]-a.z)*chord[1])/(chord[0]**2+chord[1]**2);
 assert(s>0&&s<1);const d=[a.x+s*chord[0]-m[0],a.z+s*chord[1]-m[1]],h=Math.hypot(...d);
 return {face:u, distanceM:h, outwardCos:(d[0]*n[0]+d[1]*n[1])/h};
};
const here=L.target.map(([u,v])=>{
 assert.equal(v-u,6);
 for(let j=u;j<v;j++){assert.equal(shapes.topFlag.getX(j),0);assert.equal(shapes.facadeStyle.getX(j),0);}
 const p=Array.from(a.array.subarray(u*3,v*3));
 for(const [m,n] of [[0,9],[6,12]])assert.deepEqual(p.slice(m,m+3),p.slice(n,n+3));
 assert.deepEqual(p.slice(0,3).filter((_,j)=>j!==1),p.slice(3,6).filter((_,j)=>j!==1));
 assert.deepEqual(p.slice(6,9).filter((_,j)=>j!==1),p.slice(15,18).filter((_,j)=>j!==1));
 return nearest(u,[shapes.normal.getX(u),shapes.normal.getZ(u)]);
});
assert(here[0].outwardCos<.1&&here[1].outwardCos<-.98);
const lane=Object.fromEntries(Object.entries(known).map(([k,h])=>{
 const a=shapes[k],v=a.array.subarray(L.emitted[0]*a.itemSize,L.emitted[1]*a.itemSize), j=a.array.subarray(L.protectedSameOwner[0]*a.itemSize,L.protectedSameOwner[1]*a.itemSize);
 return [k,{type:v.constructor.name, size:a.itemSize, normalized:a.normalized, whole:h, feature:sha(bytes(v)), protected:sha(bytes(j))}];
}));
const obs=JSON.parse(read(R)).frames.slice(0,2).map(({pose,P,V,eye,sizes,travel})=>{
 const {site,view,mode,standard,lease,promoted}=pose;
 assert.deepEqual({site,view,mode,standard,lease,promoted},{site:'east-light',view:'Chase',mode:'flight',standard:true,lease:true,promoted:true});
 assert.deepEqual(sizes,L.dimensions);
 return {travel,P,V,eye,sizes};
});
assert.deepEqual(obs.map(x=>x.travel),L.oldCutsForForecastOnly);
const shape=Array.from(a.array.subarray(L.emitted[0]*3,L.emitted[1]*3));
assert(shape.length===126 && shape.every(Number.isFinite));
const src=[];for(const z of ['position','normal','uv','color','topFlag','facadeStyle']){
 const a=shapes[z];src.push([z,Array.from(a.array.slice(L.emitted[0]*a.itemSize,L.emitted[1]*a.itemSize))]);
}
console.log(JSON.stringify({ scope:L.scope, cutoff:L.base, owner:proof.owner, row:L.ordinal, model:proof.normalizingCenter, local:L.frameLocalOrigin, wire:L.wire, span:L.emitted, lanes:lane, payload:Object.fromEntries(src), negativeZeros:Object.fromEntries(src.map(([k,v])=>[k,v.map((x,i)=>Object.is(x,-0)?i:-1).filter(i=>i>=0)])), street:here, archivedEyes:obs },null,2));
