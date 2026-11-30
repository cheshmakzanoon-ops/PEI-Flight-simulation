import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
const H=b=>createHash('sha256').update(b).digest('hex');
const [input,manifest,out]=process.argv.slice(2);
assert(input&&manifest&&out,'usage: node extract-envelope.mjs RAW-OWNER BUILTIN-owner.generated.ts OUTPUT.ts');
const bytes=read(manifest),manifestSHA=H(bytes);
assert.equal(manifestSHA,'6491e582f2b89061be9b4354c2bfac67406340ef4fdc4b05e3f66f70f45751a6');
const owner=JSON.parse(bytes.toString().replace('export const Q18 = ','').replace(/\s+as const;\s*$/,''));
const row=owner.rows.find(x=>x.row===177);
assert.deepEqual(row,{row:177,role:1,span:[10371,10413],pairs:[[10371,10377],[10377,10383],[10383,10389],[10389,10395]]});
const [first,end]=row.span,cap=10395,slopeEnd=10407;
const s=read(join(input,'q12000133.spans.json'));
assert.equal(H(s),'7702c82bbe6966d2ac07cd3d6e683e692a27e2e4f8157518afd1b1305dd497c2');
assert.deepEqual(JSON.parse(s).slice(177,179),row.span);
const fd=Object.fromEntries(Object.entries(owner.lanes).map(([k,p])=>{
 const b=read(join(input,'q12000133.'+k));assert.equal(H(b),p.sha);assert.equal(b.length,p.count*p.itemSize*({Float32Array:4,Uint8Array:1,Int16Array:2})[p.type]);return[k,b];
}));
const P=i=>[0,1,2].map(j=>fd.position.readFloatLE((i*3+j)*4));
const N=i=>[0,1,2].map(j=>fd.normal.readFloatLE((i*3+j)*4));
const C=i=>[0,1,2].map(j=>fd.color.readFloatLE((i*3+j)*4));
const F=i=>fd.topFlag.readFloatLE(i*4),sameXZ=(a,b)=>a[0]===b[0]&&a[2]===b[2];
const rook=H(fd.position.subarray(first*12,end*12));
assert.equal(rook,'0695fe9e512932d21b01c1c5a13d5720057645498a00245e9c9cebee4bee5d39');
const fronts=[];
for(let i=first;i<cap;i+=6){
 const [a,b,c,u,v,d]=Array.from({length:6},(_,j)=>P(i+j));
 assert.deepEqual(a,u);assert.deepEqual(c,v);assert(sameXZ(a,b)&&sameXZ(c,d)&&b[1]===c[1]&&a[1]<b[1]&&d[1]<c[1]);
 for(let j=0;j<6;j++){assert.equal(F(i+j),0);assert.equal(fd.facadeStyle[i+j],0);assert(N(i+j)[1]===0);assert.deepEqual(C(i+j),C(first));}
 fronts.push({a,b,c,d});
}
const A=fronts[0].d,B=fronts[0].a,dx=B[0]-A[0],dz=B[2]-A[2],w=Math.sqrt(dx*dx+dz*dz),ux=dx/w,uz=dz/w,y0=A[1],eave=fronts[0].b[1];
assert.equal(w,15.492509838296936);assert(A[1]<B[1]&&N(first)[2]*ux-N(first)[0]*uz>.9999999);
function local([x,y,z]){return [(x-A[0])*ux+(z-A[2])*uz,y-y0,-(x-A[0])*uz+(z-A[2])*ux];}
const sourceCap=fronts.map(q=>q.b);
const corners=fronts.map((q,i)=>{
 const next=fronts[(i+1)%4];assert.deepEqual(q.d,next.a);assert.deepEqual(q.c,next.b);assert.equal(q.b[1],eave);
 const v=local(q.a);
 return {xz:i===0?[w,0]:i===1?[0,0]:[v[0],v[2]],toe:v[1]};
});
const keys=new Map(sourceCap.map((x,i)=>[JSON.stringify(x),i]));
const nearRidge=[];
const rawTriangles=[];
for(let i=cap;i<end;i+=3){
 const ids=[0,1,2].map(k=>{
  const q=P(i+k),key=JSON.stringify(q),onSlope=i<slopeEnd;
  assert.equal(F(i+k),onSlope?1:0);assert.equal(fd.facadeStyle[i+k],0);
  assert.deepEqual(C(i+k),C(onSlope?cap:first));
  if(!keys.has(key)){assert(onSlope&&q[1]>eave);keys.set(key,keys.size);nearRidge.push(local(q));}
  return keys.get(key);
 });
 assert.equal(new Set(ids).size,3);
 rawTriangles.push(ids);
}
assert.deepEqual(rawTriangles,[[1,4,5],[1,5,0],[2,3,5],[2,5,4],[1,2,4],[3,0,5]]);
assert.equal(nearRidge.length,2);assert.equal(nearRidge[0][1],nearRidge[1][1]);assert.equal(nearRidge[0][1],7.327661514282227);
const area=corners.reduce((s,p,i)=>s+p.xz[0]*corners[(i+1)%4].xz[1]-p.xz[1]*corners[(i+1)%4].xz[0],0)*.5;
assert(area>212&&area<213);
const eaveY=eave-y0;assert.equal(eaveY,4.357661247253418);
const roofArea=rawTriangles.slice(0,4).reduce((area,t)=>{
 const [a,b,c]=t.map(i=>i<4?[corners[i].xz[0],eaveY,corners[i].xz[1]]:nearRidge[i-4]);
 const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
 const n=u.map((_,i)=>u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3]);
 assert(n[1]<-100);return area+.5*Math.hypot(...n);
},0);
const data={schema:'relative-original-gabled-shell-1',scope:'Original signed virtual eaves/plan/toes/triangles under rigid reframe; no placement or survey.',
 row:177,tile:'q12000133',oldSpan:row.span,oldWall:[first,cap],oldRoofSlope:[cap,slopeEnd],oldGableInfill:[slopeEnd,end],
 priorFacadeSpan:row.pairs[0],frontSide:0,rank:row.role,priorOwnerSHA256:manifestSHA,archivePosition:owner.lanes.position.sha,
 originalSelectedPosition:rook,originalArchiveSpans:H(s),
 sourceLaneSHA256:Object.fromEntries(Object.entries(owner.lanes).map(([k,p])=>[k,p.sha])),
 originalCatalogueWallLinear:C(first),originalCatalogueRoofLinear:C(cap),
 preservedPlanAreaM2:area,preservedRoofAreaM2:roofArea,eaveY,corners,ridge:nearRidge,
 rawRosterTri:rawTriangles,renderRosterTri:rawTriangles.map(([i,j,k])=>[i,k,j]),bottomClosureTri:[[0,1,2],[0,2,3]]};
write(out,'export const EXACT_SHELL = '+JSON.stringify(data,null,2)+' as const;\n',{flag:'wx'});
console.log(JSON.stringify({scope:data.scope,owner:data.tile+'/'+data.row,count:end-first,priorFacade:row.pairs[0],
 area,eaveY,roofArea,ridge:nearRidge,toeRange:Math.max(...corners.map(c=>c.toe))-Math.min(...corners.map(c=>c.toe)),
 lowerWalls:4,roofSlopeTri:4,gableInfillTri:2,capWindingReversedForStandalone:true,sourceSubsetSHA256:rook},null,2));
