/** Independent source audit. Computes a rigid model-local inverse only in memory and returns no placement transform. */
import assert from 'node:assert/strict';
import {EXACT_SHELL as S} from './exact-shell.generated.ts';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const H=x=>createHash('sha256').update(x).digest('hex'),dir=process.argv[2];
const b=read(join(dir,'q12000133.position')),n=read(join(dir,'q12000133.normal'));
assert.equal(H(b),S.archivePosition);assert.equal(H(n),S.sourceLaneSHA256.normal);
const vector=(v,i)=>[0,1,2].map(j=>v.readFloatLE((3*i+j)*4));
const A=vector(b,1229),B=vector(b,1224),N=vector(n,1224);
const p=B[0]-A[0],q=B[2]-A[2],w=Math.hypot(p,q),ux=p/w,uz=q/w,y=Math.min(A[1],B[1]);
assert(ux*N[2]-uz*N[0]>.9999999);
const plane=(i,up)=>{const c=S.corners[i],u=c.xz[0],v=c.xz[1];return[A[0]+ux*u-uz*v,y+(up?S.roofY:c.toe),A[2]+uz*u+ux*v];};
let pairs=0,dev=0;
const check=(i,v)=>{
 const o=vector(b,i);
 for(let j=0;j<3;j++){dev=Math.max(dev,Math.abs(v[j]-o[j]));assert.equal(Math.fround(v[j]),o[j]);}
 pairs++;
};
for(let i=0;i<10;i++){
 const j=(i+1)%10;
 [plane(i,false),plane(i,true),plane(j,true),plane(i,false),plane(j,true),plane(j,false)].forEach((v,j)=>check(1176+6*i+j,v));
}
for(const [i,q]of S.roofTriangles.entries())q.forEach((k,j)=>check(1236+i*3+j,plane(k,true)));
assert.equal(pairs,84);assert(dev<=1e-6);
console.log(JSON.stringify({scope:'Exact rigid-body audit only, local original virtual vertex identity',target:S.tile+'/'+S.row,
 matchedVertices:pairs,wallFaces:10,roofFaces:8,allWordsUnchangedAfterRigidTransform:true,maxCoordinateErrorM:dev,
 originalGeometrySource:S.observedSelectedPosition,placementTransformEncoded:false,appMount:false},null,2));
