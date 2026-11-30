import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
const H=b=>createHash('sha256').update(b).digest('hex');
const [input,manifest,out]=process.argv.slice(2);assert(input&&manifest&&out,'usage: node extract-envelope.mjs RAW-OWNER-DIR CANONICAL-owner.generated.ts OUTPUT.ts');
const s=read(manifest);assert.equal(H(s),'6491e582f2b89061be9b4354c2bfac67406340ef4fdc4b05e3f66f70f45751a6');
const seal=JSON.parse(s.toString().replace('export const Q18 = ','').replace(/\s+as const;\s*$/,''));
const old=seal.rows.find(x=>x.row===73);assert.deepEqual(old.span,[5034,5172]);
const front=old.pairs.find(s=>s[0]===5118);assert.deepEqual(front,[5118,5124]);
const spans=read(join(input,'q12000133.spans.json'));assert.equal(H(spans),'7702c82bbe6966d2ac07cd3d6e683e692a27e2e4f8157518afd1b1305dd497c2');
assert.deepEqual(JSON.parse(spans).slice(73,75),old.span);
const files=Object.fromEntries(Object.entries(seal.lanes).map(([k,p])=>{
 const b=read(join(input,'q12000133.'+k));assert.equal(H(b),p.sha);assert.equal(b.length,p.count*p.itemSize*({Float32Array:4,Uint8Array:1,Int16Array:2})[p.type]);return[k,b];
}));
const pos=i=>[0,1,2].map(j=>files.position.readFloatLE((i*3+j)*4));
const N=i=>[0,1,2].map(j=>files.normal.readFloatLE((i*3+j)*4));
const F=i=>files.topFlag.readFloatLE(i*4);
const [start,end]=old.span;const cut=5130,mid=14;
assert(pos(front[0])[1]<pos(front[1]-1)[1]);
const loops=[];
for(let i=start;i<cut;i+=6){
 const P=[...Array(6)].map((_,j)=>pos(i+j));const [a,b,c,aa,cc,d]=P;
 assert.deepEqual(a,aa);assert.deepEqual(c,cc);assert.deepEqual([a[0],a[2]],[b[0],b[2]]);assert.deepEqual([c[0],c[2]],[d[0],d[2]]);
 assert.equal(b[1],c[1]);assert(a[1]<b[1]&&d[1]<c[1]);assert(N(i)[1]===0);
 for(let j=0;j<6;j++){assert.equal(F(i+j),0);assert.equal(files.facadeStyle[i+j],0);}
 loops.push({a,b,c,d});
}
const srcA=loops[mid].d,srcB=loops[mid].a; // Same left-to-right stations as the prior /73 face.
assert.deepEqual(front,[start+mid*6,start+(mid+1)*6]);
const mapKey=p=>JSON.stringify(p);
const AX=srcB[0]-srcA[0],AZ=srcB[2]-srcA[2],W=Math.sqrt(AX*AX+AZ*AZ),ux=AX/W,uz=AZ/W;
const n=[-uz,0,ux];assert(n.reduce((v,w,j)=>v+w*N(front[0])[j],0)>.9999999);
const y0=Math.min(srcA[1],srcB[1]);function local([x,y,z]){return [(x-srcA[0])*ux+(z-srcA[2])*uz,y-y0,-(x-srcA[0])*uz+(z-srcA[2])*ux];}
const roofByKey=new Map(loops.map((r,i)=>[mapKey(r.b),i]));
assert.equal(roofByKey.size,16);
const edges=loops.map((r,i)=>{
 const q=loops[(i+1)%loops.length];assert.deepEqual(r.d,q.a);assert.deepEqual(r.c,q.b);
 const a=local(r.a),b=local(r.b);if(i===mid){a[0]=b[0]=W;a[2]=b[2]=0;}
 if(i===mid+1){a[0]=b[0]=a[2]=b[2]=0;}
 return {xz:[a[0],a[2]],toe:a[1]};
});
const triangles=[];
for(let i=cut;i<end;i+=3){
 const t=[0,1,2].map(j=>{assert.equal(F(i+j),1);assert.equal(N(i+j)[1],1);assert.equal(pos(i+j)[1],loops[0].b[1]);return roofByKey.get(mapKey(pos(i+j)));});
 assert.equal(new Set(t).size,3);assert(t.every(Number.isInteger));triangles.push(t);
}
const roofY=loops[0].b[1]-y0;
const P=edges.map(x=>x.xz);
const area=P.reduce((s,p,i)=>s+p[0]*P[(i+1)%P.length][1]-p[1]*P[(i+1)%P.length][0],0)/2;
const det=(i,j,k)=>(P[j][0]-P[i][0])*(P[k][1]-P[i][1])-(P[j][1]-P[i][1])*(P[k][0]-P[i][0]);
assert(area>200&&area<350);assert.equal(triangles.length,14);assert(triangles.every(t=>det(...t)<-0.005));
assert(Math.abs(area+triangles.reduce((s,t)=>s+det(...t)/2,0))<1e-8);
const data={schema:'relative-original-shell-1',scope:'Signed virtual footprint and top triangulation, rigid reframe only; no global transform, site attribution or height survey.',
 row:73,tile:'q12000133',oldSpan:old.span,oldWall:[start,cut],oldRoof:[cut,end],priorFacadeSpan:front,frontSide:mid,
 rank:old.role,priorOwnerSHA256:H(s),archivePosition:seal.lanes.position.sha,
 observedSelectedPosition:H(files.position.subarray(start*12,end*12)),originalArchiveSpans:H(spans),
 sourceLaneSHA256:Object.fromEntries(Object.entries(seal.lanes).map(([k,p])=>[k,p.sha])),
 preservedPlanAreaM2:area,roofY,corners:edges,roofTriangles:triangles};
write(out,'export const EXACT_SHELL = '+JSON.stringify(data,null,2)+' as const;\n',{flag:'wx'});console.log(JSON.stringify({width:W,roofY,area:area,edges:edges.map((e,i)=>({side:i,length:Math.hypot(...e.xz.map((v,k)=>v-edges[(i+1)%16].xz[k])),xz:e.xz,toe:e.toe})),triangles}));
