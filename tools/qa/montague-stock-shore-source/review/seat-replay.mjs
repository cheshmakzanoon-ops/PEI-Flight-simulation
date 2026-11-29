import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GROUND_LIFT,WORLD_COLS,WORLD_ROWS} from '../src/sim/coastal-terrain.ts';
import {MONTAGUE_FOUNDATION as F} from '../src/sim/montague-foundation.generated.ts';
import {buildStockMontagueSeat,exactStockMontagueTraces,ORIGIN,TRIANGLE_CAP} from './stock-clear-curtain.ts';
import {cap,t,c,oldCoast} from './source-screen.mjs';
const digest=a=>createHash('sha256').update(a).digest('hex');
const arr=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const W=cap.size[0],H=cap.size[1];
const xyz=(p,k,m)=>[p.getX(k)+m[0],p.getY(k),p.getZ(k)+m[2]];
export const traces=exactStockMontagueTraces(c,t,F.pinCoverDecodedSha256,F.pinTerrainSha256,oldCoast);
assert(traces);
const span=(ps,i)=>[Math.min(...ps.map(v=>v[i])),Math.max(...ps.map(v=>v[i]))];
const all=traces.flatMap(q=>q.points),[west,east]=span(all,0),[north,south]=span(all,1);
const w=(t.right-t.left)/WORLD_COLS,d=(t.bottom-t.top)/WORLD_ROWS;
function makeGround(n){
 const m=(x,z)=>[Math.floor((x-t.left)/w),Math.floor((z-t.top)/d)];
 const [i,j]=m(west,north),[i1,j1]=m(east,south);
 const ground=[],owners=[];
 for(let v=j;v<=j1;v++)for(let u=i;u<=i1;u++){
  // Exact unseamed regular World.patch numeric body; no linked/native assertion.
  const left=t.left+u*w,top=t.top+v*d,g=new T.PlaneGeometry(w,d,n,n);g.rotateX(-Math.PI/2);
  const p=g.getAttribute('position'),e=g.index,uv=g.getAttribute('uv'),M=[left+w/2,0,top+d/2];
  for(let k=0;k<p.count;k++){
   const x=p.getX(k)+left+w/2,z=p.getZ(k)+top+d/2;
   p.setY(k,t.atlasElevation(x,z)+GROUND_LIFT);uv.setXY(k,...t.uv(x,z));
  }
  let used=0,trimIdx=[n,n,0,0];
  for(let k=0;k<e.count;k+=3){
   const ids=[e.getX(k),e.getX(k+1),e.getX(k+2)],ps=ids.map(i=>xyz(p,i,M));
   if(ps.every(p=>p[0]<west)||ps.every(p=>p[0]>east)||ps.every(p=>p[2]<north)||ps.every(p=>p[2]>south))continue;
   ground.push(ps);used++;
   for(const k of ids){
    const x=k%(n+1),z=Math.floor(k/(n+1));
    trimIdx=[Math.min(x,trimIdx[0]),Math.min(z,trimIdx[1]),Math.max(x,trimIdx[2]),Math.max(z,trimIdx[3])];
   }
  }
  owners.push({key:u+'-'+v,M,n,P:digest(arr(p.array)),UV:digest(arr(uv.array)),E:digest(arr(e.array)),used,trimIdx,
   preservedExternalLatticeRim:Math.min(trimIdx[0],trimIdx[1],n-trimIdx[2],n-trimIdx[3])>=1});
  g.dispose();
 }
 return {ground,owners};
}
const sum=a=>a.reduce((p,q)=>p+q,0);
const inside=(s,x,y)=>s.every(([a,b,c])=>a*x+b*y+c>=0);
function raster(tri,near,full,bound){
 const sign=Math.sign((tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[2][0]-tri[0][0])*(tri[1][1]-tri[0][1]));
 if(!sign)return;
 const s=tri.map(([x,y],i)=>{const [u,v]=tri[(i+1)%3],a=-sign*(v-y),b=sign*(u-x);return [a,b,-a*x-b*y]});
 const [l,r]=span(tri,0),[t,b]=span(tri,1);
 for(let y=Math.max(0,Math.floor(t));y<=Math.min(H-1,Math.floor(b));y++)
 for(let x=Math.max(0,Math.floor(l));x<=Math.min(W-1,Math.floor(r));x++){
  const i=y*W+x;
  if(inside(s,x+.5,y+.5))near[i]=1;
  if(inside(s,x,y)&&inside(s,x+1,y)&&inside(s,x,y+1)&&inside(s,x+1,y+1))full[i]=1;
  if(s.every(([a,b,c])=>a*(x+(a>0))+b*(y+(b>0))+c>=0))bound[i]=1;
 }
}
const masks=(seat,pose)=>{
 const A=new Uint8Array(W*H),B=A.slice(),C=A.slice(),a=seat.positions;
 const open=new T.Matrix4().multiplyMatrices(new T.Matrix4().fromArray(pose.P),new T.Matrix4().fromArray(pose.V));
 for(let k=0;k<a.length;k+=9){
  const q=new Array(3).fill(null).map((_,i)=>{
   const j=k+i*3, x=new T.Vector4(a[j]+ORIGIN[0],a[j+1],a[j+2]+ORIGIN[2],1).applyMatrix4(open);
   assert(x.w>.08,'all proposed faces fully ahead in exact cameras');
   return [(x.x/x.w*.5+.5)*W,(.5-x.y/x.w*.5)*H];
  });
  raster(q,A,B,C);
 }
 return {centres:A,fullSquaresInOneTriangle:B,potentiallyTouches:C};
};
export const geometryByLod=[112,56,8].map(n=>{
 const faces=makeGround(n),seat=buildStockMontagueSeat(traces,faces.ground,(why,where)=>console.error(n,JSON.stringify(faces.owners),why,where));
 assert(seat,('Unable to completely seat on old CPU regular N'+n));
 return {n,faces,seat};
});
const oldPath=process.env.PEI_OLD_NORTH;
const score=oldPath?(()=>{
 const r=readFileSync(oldPath+'/sealed-capture.json');assert.equal(digest(r),cap.sourceReceiptSHA);
 const q=JSON.parse(r);
 return q.frames.map((x,i)=>{
  const b=readFileSync(oldPath+'/'+i+'-old.rgba');
  assert.equal(digest(b),x.bottomRawSHA.old);assert.equal(b.length,W*H*4);return b;
 });
})():undefined;
const oldSky=(r,m)=>{let codedOldRgb=0;
 for(let i=0;i<m.length;i++){
  if(!m[i])continue;
  const x=i%W,y=Math.floor(i/W),k=((H-1-y)*W+x)*4;
  if(r[k]===201&&r[k+1]===210&&r[k+2]===216&&r[k+3]===255)codedOldRgb++;
 }
 return codedOldRgb;
};
const result={label:'CPU source geometry projection before visibility/depth; old RGB code is only a screen coincidence, not proof of sky or expected fill.',
 surface:'Untouched original stock unstitched regular World.patch reconstruction. No fitted water/grade data applied.',
 cameraReceipt:cap.sourceReceiptSHA,geometryCap:TRIANGLE_CAP,
 traces:traces.map(q=>({ij:q.ij,branch:q.branch,pathEdges:q.points.length-1,staticHorizontalBoundM:q.bound,saddle:q.saddleCode??null})),
 lod:geometryByLod.map(({n,faces,seat})=>({n,owners:faces.owners,sha:digest(arr(seat.positions)),triangles:seat.triangleCount,worldBBox:[seat.bounds.min.toArray(),seat.bounds.max.toArray()],
  maxLocalCoordinateFloatShiftM:seat.maximumF32Shift,maxAffineGuardM:seat.maxAffineGuard,
  screen:cap.cameras.map((q,i)=>({d:q.token.d,...Object.fromEntries(Object.entries(masks(seat,q)).map(([k,v])=>[
   k,{geometryCount:sum(v),...(score?{coincidentOldRGB201_210_216:oldSky(score[i],v)}:{})}]))}))
 }))};
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(result,null,2));
