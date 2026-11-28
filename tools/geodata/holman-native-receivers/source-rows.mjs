/** Reconstruct complete source-row horizontal streams for exact native address matching, not a fit. */
import * as T from 'three';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {decodeRoads,Roads} from '../../../src/render/roads.ts';
import {parkingGeometry,decodeParkingSurfaces} from '../../../src/render/parking-surfaces.ts';
import {Terrain} from '../../../src/sim/terrain.ts';import {Cover} from '../../../src/sim/cover.ts';
const base=process.argv[2],out=process.argv[3];mkdirSync(out);
const file=n=>readFileSync(join(base,n));
const gz=s=>gunzipSync(file(s));
const sha=b=>createHash('sha256').update(b).digest('hex');
const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const terrainMeta=JSON.parse(file('public/world/terrain.json')),height=gz('public/world/'+terrainMeta.file);
const terrain=new Terrain(terrainMeta,new Int16Array(ab(height)));
const coverMeta=JSON.parse(file('public/world/cover.json')),coverBytes=gz('public/world/'+coverMeta.file),cover=new Cover(coverMeta.width,coverMeta.height,coverBytes);
const parking=gz('public/world/ground/odbl/v1/parking-surfaces.bin.gz'),source=gz('data/odbl/parking-surfaces/sources.json.gz'),roadsraw=gz('public/world/roads.bin.gz');
assert.equal(sha(parking),'071f8b599e27afcda8a1924cb152135f342c47756de1667fea28c0fdbb294303');
assert.equal(sha(roadsraw),'72528a1b26b68ee345e5047f30f2c9b49a3c18edeaccaf3e759ead296d3276c1');
const bysrc=JSON.parse(source).tilePieceSourceIds.find(([xy])=>String(xy)==='-45,11')[1];
const dest=decodeParkingSurfaces(ab(parking)).find(t=>t.id==='-45,11'),roads=decodeRoads(ab(roadsraw));
assert(dest&&dest.lots.length===bysrc.length);
const save=(q,ext)=>{const b=Buffer.from(q.buffer,q.byteOffset,q.byteLength),hex=sha(b);writeFileSync(join(out,hex+ext),b);return {sha256:hex,bytes:b.length,file:hex+ext};};
const exchange=(mesh,id,kind,fn)=>{
 const p=mesh.getAttribute('position'),xs=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){xs[2*i]=p.getX(i);xs[2*i+1]=p.getZ(i);}
 return {id,kind,count:p.count,xz:save(xs,'.xz'),...fn(mesh)};
};
const emitted=[];
for(const [n,lot] of dest.lots.entries()){
 const q=parkingGeometry({...dest,lots:[lot]},terrain,(x,z)=>cover.distance(terrain,x,z)>=.55);
 if(q.geometry.getAttribute('position').count)emitted.push(exchange(q.geometry,bysrc[n],'parking',m=>({parkLayer:save(m.getAttribute('parkLayer').array,'.park')})));
 q.geometry.dispose();
}
const rawRoad=(ord,seat)=>{
 const row=roads[ord],s=[];
 for(let i=1;i<row.points.length;i++){
  const a=row.points[i-1], b=row.points[i], dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
  if(l<.05)continue;
  const n=Math.ceil(l/500);
  for(let j=0;j<n;j++){
   const p=j/n,q=(j+1)/n,x=a.x+p*dx,z=a.z+p*dz,u=a.x+q*dx,v=a.z+q*dz;
   if(Math.floor((x+u)/10000)===-10&&Math.floor((z+v)/10000)===2)s.push(x,z,u,v,row.flags);
  }
 }
 if(!s.length)return;
 const tile={x:-47500,z:12500,segments:s}, opts=new Map([['-10,2',tile]]);
 const instance=new Roads(new T.Scene(),opts,terrain,undefined,undefined,sha(roadsraw),seat?{terrain,cover}:undefined);
 const mesh=instance.mesh(tile,[],seat),res=exchange(mesh.geometry,String(ord),seat?'road-seated':'road',()=>({flag:row.flags}));
 mesh.geometry.dispose();return res;
};
for(const n of [2822,2841])for(const seated of [false,true]){const r=rawRoad(n,seated);if(r)emitted.push(r);}
writeFileSync(join(out,'registry.json'),JSON.stringify({scope:'Terminal source-roster reconstruction. Admission separately requires complete vertex-for-vertex unique match against actual submitted original native position XZ; parking also requires entire parkLayer.',parkingData:sha(parking),parkingSourceMap:sha(source),roadData:sha(roadsraw),terrain:sha(height),cover:sha(coverBytes),emitted},null,2)+'\n');
console.log(emitted.map(q=>[q.kind,q.id,q.count]));
