/** Independent source audit. Replays exact raw P under an inverse rigid reframe, no transform emitted. */
import assert from 'node:assert/strict';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const H=x=>createHash('sha256').update(x).digest('hex'),dir=process.argv[2];
const raw=read(join(dir,'q12000133.position')),normals=read(join(dir,'q12000133.normal'));
assert.equal(H(raw),S.archivePosition);assert.equal(H(normals),S.sourceLaneSHA256.normal);
assert.equal(H(raw.subarray(10371*12,10413*12)),S.originalSelectedPosition);
const f=(r,i)=>[0,1,2].map(j=>r.readFloatLE((3*i+j)*4));
const a=f(raw,10376),b=f(raw,10371),n=f(normals,10371);
const dx=b[0]-a[0],dz=b[2]-a[2],w=Math.hypot(dx,dz),ux=dx/w,uz=dz/w,y0=Math.min(a[1],b[1]);
assert(ux*n[2]-uz*n[0]>.9999999);
let pairs=0,dev=0,quantization=0;
const check=(i,v)=>{
 const ref=f(raw,i);
 for(const record of [v,v.map(x=>Math.fround(x))]){
  const [x,y,z]=record,m=[a[0]+ux*x-uz*z,y0+y,a[2]+uz*x+ux*z];
  for(let j=0;j<3;j++){
   if(record===v){dev=Math.max(dev,Math.abs(m[j]-ref[j]));assert.equal(Math.fround(m[j]),ref[j]);}
   else quantization=Math.max(quantization,Math.abs(m[j]-ref[j]));
  }
 }
 pairs++;
};
const loc=(i,t=true)=>i<4?[S.corners[i].xz[0],t?S.eaveY:S.corners[i].toe,S.corners[i].xz[1]]:S.ridge[i-4];
for(let i=0;i<4;i++){
 const j=(i+1)%4;
 [loc(i,false),loc(i),loc(j),loc(i,false),loc(j),loc(j,false)].forEach((v,j)=>check(10371+6*i+j,v));
}
for(const [i,q]of S.rawRosterTri.entries())q.forEach((k,j)=>check(10395+i*3+j,loc(k)));
assert.equal(pairs,42);assert(dev<1e-8&&quantization<1.5e-6);
console.log(JSON.stringify({scope:'Original virtual vertex relative rigid-body audit only, not a current building survey',
 target:S.tile+'/'+S.row,matchedVertices:pairs,wallFaces:4,roofSlopes:4,exactOldGableFaces:2,rawWordsRoundBack:true,
 maxCoordinateErrorM:dev,maxPortableFloat32RecenterErrorM:quantization,
 originalGableCapOrderReversedOnlyForExteriorCull:true,
 originalGeometrySource:S.originalSelectedPosition,placementTransformEncoded:false,appMount:false},null,2));
