import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const repo=resolve(process.argv[2]??'.'),camera=JSON.parse(readFileSync(0,'utf8'));
const base=pathToFileURL(repo+'/src/').href;
registerHooks({
 resolve(i,c,next){return i==='three'||i.startsWith('three/')?next(i,{...c,parentURL:pathToFileURL(repo+'/package.json').href}):next(i,c);},
 load(u,c,next){const a=next(u,c);return u.startsWith(base)&&a.source?{...a,source:Buffer.from(a.source).toString().replaceAll('import.meta.env.BASE_URL',"'/offline-audit-only/'")}:a;}
});
const read=s=>readFileSync(repo+'/'+s),j=s=>JSON.parse(read(s)),sha=b=>createHash('sha256').update(b).digest('hex');
const imp=s=>import(pathToFileURL(repo+'/'+s).href);
const THREE=await import('three');
const {Terrain}=await imp('src/sim/terrain.ts'),{WORLD_COLS,WORLD_ROWS,SURVEY_LOD}=await imp('src/sim/coastal-terrain.ts');
const {RUNWAYS}=await imp('src/sim/places.ts'),{World}=await imp('src/render/world.ts');
const p='public/world/',spec=j(p+'terrain.json'),bytes=gunzipSync(read(p+spec.file));assert.equal(sha(bytes),spec.sha256);
assert.equal(spec.sha256,'661f78b0ede8782741231e4b58196c138a8a3d5d8076da5cfce4106c350f925d');
assert.equal(THREE.REVISION,'187');
const t=new Terrain(spec,new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2));
const W=(t.right-t.left)/WORLD_COLS,H=(t.bottom-t.top)/WORLD_ROWS;
const mat=new THREE.MeshBasicMaterial();
const patchCache=new Map();
const patch=(i,k,n)=>{
 const id=[i,k,n].join(':');if(patchCache.has(id))return patchCache.get(id);
 const geom=World.prototype.patch.call({terrain:t,mat},t.left+i*W,t.top+k*H,W,H,n);geom.updateMatrixWorld();
 patchCache.set(id,geom);return geom;
};
const tile=(x,z)=>[Math.floor((x-t.left)/W),Math.floor((z-t.top)/H)];
// Project the largest physically reachable old/new filtered replacement
// rectangles, before seeing any changed pixels. Uses separate XYZ sources.
function clip(poly,dist){
 const arr=[];for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],u=dist(a),v=dist(b);
  if(u>=0)arr.push(a);
  if((u>=0)!==(v>=0))arr.push(a.map((x,k)=>x+(b[k]-x)*u/(u-v)));
 }return arr;
}
const support=[27,94].map(c=>[(c/128-.5)*45.72-1.25,((c+8)/128-.5)*45.72+1.25,222,264]).concat([[-19.65,-8.85,296.5,346.5],[7.1,17.9,296.5,346.5]]);
const metricRole=RUNWAYS[1];
assert.equal(metricRole.id,'CYYG10');assert.equal(metricRole.width,45.72);
assert(Math.abs(metricRole.length-2133.6)<1e-7&&Math.abs(metricRole.p.x-5452.609202538738)<1e-7&&Math.abs(metricRole.p.z-22909.99715933596)<1e-7);
const worker=(x,z)=>{
 const [sx,sz]=tile(x,z);
 return patch(sx,sz,112);
};
const result=[],wy=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
const mesh=worker(metricRole.p.x+metricRole.dx*286,metricRole.p.z+metricRole.dz*286);
const g=mesh.geometry,P0=g.attributes.position,idx=g.index.array;
const xy=Array.from({length:P0.count},(_,k)=>{
 const x=P0.getX(k)+mesh.position.x,y=P0.getY(k)+mesh.position.y,z=P0.getZ(k)+mesh.position.z;
 const dx=x-metricRole.p.x,dz=z-metricRole.p.z;
 return [x,y,z,dx*metricRole.dx+dz*metricRole.dz,-dx*metricRole.dz+dz*metricRole.dx];
});
const ground=[];
for(const [w0,w1,s0,s1]of support){
 const F=[];let area=0;
 // Apron reserve is conservatively expanded by 10mm to cover F32 math/center changes.
 const pad=.01;
 for(let k=0;k<idx.length;k+=3){
  let t=[xy[idx[k]],xy[idx[k+1]],xy[idx[k+2]]];
  for(const f of [q=>q[3]-s0+pad,q=>s1+pad-q[3],q=>q[4]-w0+pad,q=>w1+pad-q[4]])t=clip(t,f);
  if(t.length<3)continue;
  const [x,z]=t[0].slice(3,5);
  area+=Math.abs(t.reduce((sum,c,i)=>{const d=t[(i+1)%t.length];return sum+(c[3]-x)*(d[4]-z)-(c[4]-z)*(d[3]-x);},0))/2;
  F.push(t.map(q=>q.slice(0,3)));
 }
 const ex=(w1-w0+2*pad)*(s1-s0+2*pad);assert(Math.abs(area-ex)<1e-8);ground.push({groundAreaM2:area,faces:F});
}
for(const f of camera.results){
 const V=f.VWorldToCamera,E=f.eye, fy=1/Math.tan(53*Math.PI/360),W=1080,H=640;
 const score=f.targetProjectionGroundXYZ.map(([x,y,z])=>{
  wy.ray.origin.set(x,100,z);
  const h=wy.intersectObject(worker(x,z))[0];return Math.abs(h.point.y-y);
 });
 assert.equal(score.length,24);assert(score.every(x=>x<1e-6));
 function screen(p){
  const d=p.map((x,i)=>x-E[i]),q=[0,1,2].map(i=>d[0]*V[0][i]+d[1]*V[1][i]+d[2]*V[2][i]);
  assert(q[2]<-.08);
  return [W/2+H/2*q[0]*fy/(-q[2]), H/2-H/2*q[1]*fy/(-q[2])];
 }
 result.push({frame:f.index,elevationFitMaxM:Math.max(...score),support:ground.map(x=>({groundAreaM2:x.groundAreaM2,polys:x.faces.map(q=>q.map(screen))}))});
}
const meshXYZ=mesh.position.toArray();mat.dispose();for(const p of patchCache.values())p.geometry.dispose();
console.log(JSON.stringify({scope:'Independent maximal physical receiver support instead of in-shader mask, plus 10mm in world prior to projection. Not actual raster coverage or exact fractional square AA.',terrainTileXYZ:meshXYZ,supportWwSs:support,receipts:result},null,2));
