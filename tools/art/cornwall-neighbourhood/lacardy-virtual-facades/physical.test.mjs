import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {makeLacardyFaces,originalProof} from './facade.ts';
import {SIGNED} from './owners.generated.ts';
const L=makeLacardyFaces(originalProof());
const F=L.mesh.geometry, p=F.getAttribute('position'),n=F.getAttribute('normal'),c=F.getAttribute('color'),u=F.getAttribute('_ownerSlot'),r=F.getAttribute('_apertureRole');
const tuples=(f)=>Array.from({length:f.count},(_,i)=>[f.getX(i),f.getY(i),f.getZ(i)]);
const X=tuples(p),N=tuples(n),C=tuples(c);
const sub=(a,b)=>a.map((v,k)=>v-b[k]);const dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
function calc(B){
 const q=Array.from({length:6},(_,i)=>B.slice(i*3,i*3+3)),a=q[0],b=q[5];
 const t=sub(b,a);t[1]=0;
 const W=Math.hypot(...t);
 const X=t.map(x=>x/W), N=[X[2],0,-X[0]],Y=q[1][1];
 return {orig:q,W,a,b,X,N,Y,P:p=>[dot(sub(p,a),X),p[1],dot(sub(p,a),N)]};
}
const signedArea=(a,b,c)=>.5*((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
const almost=(a,b,e)=>assert(Math.abs(a-b)<=e,a+' vs '+b);
function geom(row){
 const q=calc(row.old.position);
 const f=L.faces.find(z=>z.own===row.i);
 assert(f);
 const [a,b]=f.vertexSpan;const art=X.slice(a,b).map(q.P);
 const tris=[];
 for(let j=0;j<art.length;j+=3)tris.push({p:art.slice(j,j+3),role:r.getX(a+j)});
 return {q,f,a,b,art,tris};
}
function ray(tri,x,y){
 const [a,b,c]=tri.p,den=signedArea(a,b,c);
 if(Math.abs(den)<1.e-11)return;
 const p=[x,y,0],u=signedArea(p,b,c)/den,v=signedArea(a,p,c)/den,w=1-u-v;
 if(Math.min(u,v,w)>-2.e-7)return {depth:a[2]*u+b[2]*v+c[2]*w,role:tri.role};
}
function first(T,x,y){
 const q=T.flatMap(t=>ray(t,x,y)??[]);
 return q.sort((a,b)=>b.depth-a.depth)[0];
}
function inside(poly,p){
 let hit=false;for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  if((a[1]>p[1])!==(b[1]>p[1])&&(p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])))hit=!hit;
 }return hit;
}
function distance(poly,p){
 let d=Infinity;for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],q=sub(b,a),r=sub(p,a);
  const j=Math.max(0,Math.min(1,dot(q,r)/dot(q,q)));
  d=Math.min(d,Math.hypot(...r.map((x,k)=>x-j*q[k])));
 }return d;
}
test('strict applicability is two exact original source sides in exact order; one or forged lane never arms',()=>{
 const proofs=originalProof();assert.equal(makeLacardyFaces([proofs[1],proofs[0]]),undefined);
 assert.equal(makeLacardyFaces(proofs.slice(0,1)),undefined);
 for(const k of ['position','normal','uv','topFlag','facadeStyle','color']){
  const K=originalProof();K[0].lanes[k][0]+=1;
  assert.equal(makeLacardyFaces(K),undefined,k);
 }
 const K=originalProof();K[0].lanes.uv=Array.from(K[0].lanes.uv);
 assert.equal(makeLacardyFaces(K),undefined);
});
test('same detached position lanes, exact old signed toe/eave corners, finite normals and no outboard volume',()=>{
 assert(L.oneMaterialOneDraw&&L.triangles<=500&&!F.index&&p.count===L.triangles*3);
 assert(L.mesh.material.depthWrite&&!L.mesh.material.transparent&&!L.mesh.material.map);
 assert.equal(F.groups.length,0);assert.equal(p.count,1308);
 for(const Z of SIGNED.owners){
  const {q,f,a,b,art}=geom(Z);
  for(const z of q.orig)assert(X.slice(a,b).some(p=>p.every((x,i)=>Object.is(x,z[i]))));
  for(let j=0;j<art.length;j++){
   const d=art[j],yToe=q.a[1]+(q.b[1]-q.a[1])*d[0]/q.W;
   assert(d[0]>=-1.3e-5&&d[0]<=q.W+1.3e-5);
   assert(d[1]>=yToe-1.3e-5&&d[1]<=q.Y+1.3e-5);
   assert(d[2]<=1.3e-5&&d[2]>=-(Z.i===71?.239:.267)-1.3e-5);
   const [x,_,z]=X[a+j];
   if(d[2]<-.075)assert(inside(Z.wholeStockPlanLocalXZ,[x,z])&&distance(Z.wholeStockPlanLocalXZ,[x,z])>.067);
   assert(C[a+j].every(v=>v>0&&v<.70)&&u.getX(a+j)===Z.i);
   almost(Math.hypot(...N[a+j]),1.,2e-6);
  }
 }
});
test('flat wall is original area minus genuine openings; pane backs and separate bevel depth seal them',()=>{
 for(const Z of SIGNED.owners){
  const {q,f,tris,art}=geom(Z);
  assert.equal(f.cavities.length,Z.i===71?5:6);
  let missing=0;const old=q.W*(q.Y-(q.a[1]+q.b[1])*.5),stages=[];
  for(const o of f.cavities){
   const [u,y,U,Y]=o.outer,w=(U-u);
   missing+=w*(Y-y);
   assert(y>Z.historicalFloor.maxAbsoluteGroundY+.40);
   for(const [x,y]of o.glassProbes){
    const s=first(tris,x,y);
    assert.equal(s.role,L.roles.glaze);almost(s.depth,-o.setbackM,.000023);
   }
   const side=first(tris,u+.095, (y+Y)*.5), near=first(tris,u+.026,(y+Y)*.5);
   assert(side.depth<-.08&&side.depth>-.112&&near.depth< -.022&&near.depth>-.072);
   assert(side.role===L.roles.casement&&near.role===L.roles.sideJamb);
   stages.push([near.depth,side.depth]);
  }
  const front=tris.filter(z=>z.role===L.roles.main||z.role===L.roles.base||z.role===L.roles.belt||z.role===L.roles.head)
    .map(z=>Math.abs(signedArea(...z.p))).reduce((s,v)=>s+v,0);
  almost(front,old-missing,.0015);
  assert(missing/old>.11&&missing/old<.27);
  const base=q.a[1],H=q.Y-base;
  for(let u=0;u<100;u++)for(let v=0;v<73;v++){
   const x=q.W*(u+.49139)/100,y=base+(v+.39173)*H/73;
   assert(first(tris,x,y), Z.i+' open ray '+x+','+y);
  }
  for(const x of [-.01,q.W+.01])assert(!first(tris,x,q.Y-.1));
  assert(!first(tris,q.W*.5,q.Y+.01));
 }
});
test('stock complement is a witness only and all held roof/other vertices retain full ordered custody',()=>{
 const eb=readFileSync('payload/future-unchanged-stock-complement.u16le.bin'),e=new Uint16Array(eb.buffer,eb.byteOffset,eb.byteLength/2);
 const lost=new Set(Array.from({length:31812},(_,i)=>i));let prev=-1;
 for(const k of e){assert(k>prev);lost.delete(k);prev=k;}
 assert.deepEqual([...lost],[4935,4936,4937,4938,4939,4940,5799,5800,5801,5802,5803,5804]);
 for(const [a,b]of SIGNED.oldWallPeerAndRoofRowsProtected)for(let i=a;i<b;i++)assert(!lost.has(i));
});
