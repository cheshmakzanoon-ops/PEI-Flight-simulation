import {writeFileSync as write,mkdirSync as mkdir,readFileSync as load}from'node:fs';
import {createHash}from'node:crypto';
import {gzipSync}from'node:zlib';
import {Matrix4,Vector3}from'three';
import assert from'node:assert/strict';
import {create,plan}from'./fixture.mjs';

const H=x=>createHash('sha256').update(x).digest('hex');
const {art}=await create();
const port=load(process.env.PORT_RECEIPT);assert.equal(H(port),'f7899d24ce55d16e45128022002d40e502b3d4b9603c1d1f4cc76375411909ec');
const w=JSON.parse(plan()),caps=JSON.parse(port).samePhysicalFrame;
assert.deepEqual([caps.d,caps.time],w.oldLookout);
const pv=new Matrix4().fromArray(caps.projection).multiply(new Matrix4().fromArray(caps.inverse)).multiply(new Matrix4().fromArray(art.stockWorld));
const batch={};
const finish=process.argv.includes('--emit');
if(finish)mkdir('payload',{recursive:true});
const keep=(name,data,format,components)=>{
 const b=Buffer.from(data.buffer,data.byteOffset,data.byteLength),z=gzipSync(b,{level:9}),file='payload/'+name+'.gz';
 batch[name]={file,format,components,count:data.length/components,rawBytes:b.length,rawSha256:H(b),bytes:z.length,sha256:H(z)};
 if(finish)write(file,z);
};
for(const key of ['position','normal','ptFacadeChart','ptJoineryChart']){
 const a=art.mesh.geometry.getAttribute(key);
 keep(key+'.f32le',a.array,'Float32LE',a.itemSize);
}
keep('stock-remainder.u16le',art.indexCopy('stock'),'Uint16LE',1);
keep('v3-union-remainder.u16le',art.indexCopy('exact-v3-complement'),'Uint16LE',1);
const pose=(x,y,z)=>{const p=new Vector3(x,y,z).applyMatrix4(pv);return [600*(p.x+1),380*(1-p.y)];};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const polygon=(q)=>Math.abs(q.reduce((s,a,i)=>s+a[0]*q[(i+1)%q.length][1]-a[1]*q[(i+1)%q.length][0],0))*.5;
const f=art.roles.map(role=>{
 const owner=w.owners.find(x=>x.id===role.id),wall=owner.faces.find(y=>y.side===role.side);
 const [l,, ,r]=wall.oldRect,dx=(r[0]-l[0])/wall.width,dz=(r[2]-l[2])/wall.width,sign=owner.outward;
 const v=(x,y,d=0)=>pose(l[0]+dx*x-sign*dz*d,y,l[2]+dz*x+sign*dx*d);
 const projectedApertures=role.art.apertures.map(o=>{
  const a=[v(o.lo,o.bottom),v(o.hi,o.bottom),v(o.hi,o.top),v(o.lo,o.top)];
  return {horizontalMouth1xPx:Math.min(distance(a[0],a[1]),distance(a[2],a[3])),
   verticalMouth1xPx:Math.min(distance(a[3],a[0]),distance(a[2],a[1])),
   unoccludedMouthAreaPx2:polygon(a),maxSameCornerDepthParallaxPx:Math.max(distance(a[0],v(o.lo,o.bottom,o.depth)),distance(a[2],v(o.hi,o.top,o.depth)))};
 });
 return {...role,projectedApertures};
});
const out={scope:'Detached one opaque authored candidate for original four q032122 walls. No active pixels, fresh object authority, material survey, or app mount.',
 receipt:H(port),matchedPortPose:{d:caps.d,time:caps.time,view:caps.view},cameraNote:'Exact archived 1200×760 P/V @ DPR1 from existing port; projections are unoccluded CPU and not visible gains or MSAA samples.',
 q:w.q,stockModel:art.stockWorld,sourceFixture:w.sourceFixture,removed:art.removed,existingV3OmissionsUnchanged:w.reservedV3,
 exactProtectedRoofCount:w.owners.reduce((n,x)=>n+x.roof[1]-x.roof[0],0),
 geometry:{triangles:art.triangleCount,oneBatch:art.authoredDraws,additionalThan20StockFaces:art.triangleCount-20,
 sources:[...Object.keys(batch)],maxRoundOutwardM:Math.max(...f.map(x=>x.maxRoundedOutwardM)),maxDepthRoundingM:Math.max(...f.map(x=>x.maxQuantizationM)),
 transport:'4 authored independent little-endian Float32 lanes + two alternative exact stock complement U16 EBOs, compressed alone; original geometry not modified'},
 provenance:{groundHistoricalOnly:true,shippedFloorFaces:[...new Set(w.owners.flatMap(x=>x.faces.flatMap(y=>y.groundIntervals.map(z=>z.facet))))].sort((a,b)=>a-b)},
 roles:f,lanes:batch};
console.log(JSON.stringify(out,null,2));art.dispose();
