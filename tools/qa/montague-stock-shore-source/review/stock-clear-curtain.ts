/** Detached stock Montague auxiliary curtain, not a scene/component installer.
 * Original coast, wet/dry, terrain and actors always stay in place. */
import * as T from 'three';
import type {Cover} from '../src/sim/cover.ts';
import type {Terrain} from '../src/sim/terrain.ts';
import {OCEAN_Y} from '../src/sim/terrain.ts';
import type {ShoreSegment} from '../src/sim/shoreline.ts';
import {MONTAGUE_FOUNDATION as F} from '../src/sim/montague-foundation.generated.ts';
type UV=readonly [number,number];
type P=readonly [x:number,y:number,z:number];
export type OldFace=readonly [P,P,P];
type Quad=readonly [a:number,b:number,c:number,d:number];
type Pair=readonly [number,number];
export const CELLS=Object.freeze([
 {ij:[2932,2196],q:[10,0,-11,-12],pairs:[[1,3]]},
 {ij:[2933,2197],q:[-11,-4,14,4],pairs:[[1,3]]},
 {ij:[2934,2196],q:[0,-3,4,-4],pairs:[[1,2]]},
 {ij:[2935,2196],q:[-3,-3,14,4],pairs:[[1,3]]},
 {ij:[2936,2195],q:[4,-7,4,-3],pairs:[[0,3],[1,2]]},
] as const);
export const CURVE_ERROR=.047, VERTICAL_OVERLAP=.095, MAX_AFFINE_GUARD=.018, TRIANGLE_CAP=768;
export const ORIGIN=[42304,0,37376] as const;
const eq=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const EPS=1e-10;
export function stockField([a,b,c,d]:Quad,[u,v]:UV){
 return a+(b-a)*u+(d-a)*v+(a-b+c-d)*u*v;
}
const nearEq=(a:number,b:number)=>Math.abs(a-b)<1e-8;
function edge(q:Quad,i:number):UV|undefined{
 const [a,b,c,d]=q, k=i===0?[a,b]:i===1?[b,c]:i===2?[d,c]:[a,d];
 if((k[0]>=0)===(k[1]>=0))return;
 const t=k[0]/(k[0]-k[1]);
 return i===0?[t,0]:i===1?[1,t]:i===2?[t,1]:[0,t];
}
/** Known old endpoints only. Nonzero analytic saddle in the exact pinned source
 * selects two separated hyperbola branches. Never generalize to unseen tables. */
function branch(q:Quad,p:UV,r:UV,dx:number,dz:number){
 const [a,b,c,d]=q,B=b-a,C=d-a,D=a-b+c-d,
  u=Number(Math.abs(p[0]-r[0])*dx<Math.abs(p[1]-r[1])*dz) as 0|1,v=(1-u) as 0|1,
  k=u===0?C:B,n=u===0?B:C,perp=u===0?dz:dx;
 const d0=(x:number)=>k+D*x,N=a*D-n*k;
 if(Math.abs(p[u]-r[u])<EPS||d0(p[u])*d0(r[u])<=0)return;
 const points:UV[]=[p];let worst=0;
 const add=(p:UV,r:UV,depth:number):boolean=>{
  const dt=Math.abs(r[u]-p[u]),lo=Math.min(Math.abs(d0(p[u])),Math.abs(d0(r[u]))),
   bound=.25*Math.abs(D*N)*dt*dt*perp/lo**3;
  if(!(lo>0)||!Number.isFinite(bound)||points.length>96)return false;
  if(bound<=CURVE_ERROR){points.push(r);worst=Math.max(worst,bound);return true;}
  if(depth>=16)return false;
  const x=(p[u]+r[u])*.5,y=-(a+n*x)/d0(x),m:UV=u===0?[x,y]:[y,x];
  return y>=-EPS&&y<=1+EPS&&Math.min(p[v],r[v])-EPS<=y&&y<=Math.max(p[v],r[v])+EPS&&add(p,m,depth+1)&&add(m,r,depth+1);
 };
 if(add(p,r,0)&&points.every(p=>Math.abs(stockField(q,p))<1e-10))return {points,bound:worst};
}
export type Trace=Readonly<{ij:readonly [number,number];branch:number;points:readonly UV[];bound:number;stock:ShoreSegment;saddleCode?:number}>;
export function exactStockMontagueTraces(cover:Cover,terrain:Terrain,decodedCover:string,decodedTerrain:string,oldSegments:readonly ShoreSegment[]):Trace[]|undefined{
 if(cover.width!==4096||cover.height!==2720||terrain.spec.width!==4096||terrain.spec.height!==2720||
  !eq(terrain.spec.bounds,[-64.47,45.94,-61.93,47.1])||
  cover.sourceSha!==F.pinCoverSha256||decodedCover!==F.pinCoverDecodedSha256||decodedTerrain!==F.pinTerrainSha256||
  cover.basin||cover.baywalk||cover.montague||cover.wharfToe||CELLS.length!==F.water.contourReviewCells.length||
  !CELLS.every((c,i)=>eq(c.ij,F.water.contourReviewCells[i])))return;
 const dx=(terrain.right-terrain.left)/cover.width,dz=(terrain.bottom-terrain.top)/cover.height;
 const w=cover.width,rows:Trace[]=[];
 for(const row of CELLS){
  const [i,j]=row.ij,index=(j*w+i)*2+1;
  const words=[cover.bytes[index]-128,cover.bytes[index+2]-128,cover.bytes[index+2*w+2]-128,cover.bytes[index+2*w]-128] as const;
  if(!eq(words,row.q))return;
  const x=terrain.left+(i+.5)*dx,z=terrain.top+(j+.5)*dz;
  if(cover.waterInsets.some(s=>s.intersects(x,z,x+dx,z+dz))||
     terrain.surveyGrids.some(s=>s.x0<=x+dx&&s.x1>=x&&s.z0<=z+dz&&s.z1>=z))return;
  const [a,b,c,d]=words,B=b-a,C=d-a,D=a-b+c-d,critical=[-C/D,-B/D],saddleCode=D!==0&&critical.every(x=>x>0&&x<1)?(a*c-b*d)/D:undefined;
  // Preserve min distance from the ambiguous value and the literal signed pairing.
  if(i===2936&&saddleCode!==-5/18||i===2934&&saddleCode!==-12/11)return;
  const endpoints=(k:number)=>edge(words,k);
  const world=([u,v]:UV)=>[x+u*dx,z+v*dz] as const;
  for(const [k,pair] of (row.pairs as readonly Pair[]).entries()){
   const p=endpoints(pair[0]),r=endpoints(pair[1]);if(!p||!r)return;
   const q=branch(words,p,r,dx,dz);if(!q)return;
   const [a,b]=[world(p),world(r)];
   const old=oldSegments.filter(s=>nearEq(s.ax,a[0])&&nearEq(s.az,a[1])&&nearEq(s.bx,b[0])&&nearEq(s.bz,b[1])||
    nearEq(s.bx,a[0])&&nearEq(s.bz,a[1])&&nearEq(s.ax,b[0])&&nearEq(s.az,b[1]));
   if(old.length!==1||old[0].seatedLegacyArc||old[0].baywalk)return;
   rows.push({ij:row.ij,branch:k,points:q.points.map(world),bound:q.bound,stock:old[0],saddleCode});
  }
 }
 if(rows.length===6&&new Set(rows.map(q=>q.stock)).size===6)return rows;
}
function place(a:UV,b:UV,t:number):UV{return [mix(a[0],b[0],t),mix(a[1],b[1],t)];}
function weights(p:UV,face:OldFace){
 const [a,b,c]=face,p0=p[0]-a[0],p1=p[1]-a[2],
  ax=b[0]-a[0],az=b[2]-a[2],bx=c[0]-a[0],bz=c[2]-a[2],div=ax*bz-az*bx;
 if(!Number.isFinite(div)||Math.abs(div)<=EPS)return;
 const u=(p0*bz-p1*bx)/div,v=(ax*p1-az*p0)/div;return [1-u-v,u,v] as const;
}
function intersectFace(a:UV,b:UV,f:OldFace){
 const p=weights(a,f),q=weights(b,f);if(!p||!q)return;
 let lo=0,hi=1;
 for(let i=0;i<3;i++){
  const base=p[i],delta=q[i]-base;
  if(Math.abs(delta)<EPS){if(base< -EPS)return;continue;}
  if(delta>0)lo=Math.max(lo,-base/delta);else hi=Math.min(hi,-base/delta);
 }
 if(lo>=hi-EPS)return;
 const y0=p[0]*f[0][1]+p[1]*f[1][1]+p[2]*f[2][1],y1=q[0]*f[0][1]+q[1]*f[1][1]+q[2]*f[2][1];
 if(!Number.isFinite(y0+y1))return;
 return {lo,hi,y0,y1};
}
type Seat=Readonly<{geometry:T.BufferGeometry;positions:Float32Array;triangleCount:number;intervals:number;maximumF32Shift:number;maxAffineGuard:number;bounds:T.Box3}>;
/** Compile one genuine vertical curtain on the closed recipient surfaces.
 * Recipient faces are the original finite typed P/E reconstructed/leased outside this preview.
 * Uses every old split facet and splits where max/min changes at the original sea level.
 * Refuses holes and ambiguous independent overlapping surfaces, not just bad endpoints. */
export function buildStockMontagueSeat(traces:readonly Trace[],ground:readonly OldFace[],refused?:(reason:string,at?:readonly number[])=>void):Seat|undefined{
 const stop=(reason:string,at?:readonly number[])=>{refused?.(reason,at);return undefined;};
 if(!traces.length||!ground.length)return;
 const p:number[]=[];let count=0,maxAffineGuard=0;
 const top=(y:number)=>Math.max(y,OCEAN_Y)+VERTICAL_OVERLAP,bottom=(y:number)=>Math.min(y,OCEAN_Y)-VERTICAL_OVERLAP;
 function vertex(x:number,y:number,z:number){p.push(x-ORIGIN[0],y,z-ORIGIN[2]);}
 type Knot=Readonly<{t:number;y:number}>;
 function layer(a:UV,b:UV,curve:readonly Knot[],l:number,h:number):boolean{
  const qa=curve[l],qb=curve[h],u0=top(qa.y),u1=top(qb.y),b0=bottom(qa.y),b1=bottom(qb.y);
  let upper=0,lower=0,split=-1,err=0;
  for(let i=l+1;i<h;i++){
   const q=curve[i],t=(q.t-qa.t)/(qb.t-qa.t),above=top(q.y)-mix(u0,u1,t),below=mix(b0,b1,t)-bottom(q.y);
   upper=Math.max(upper,above);lower=Math.max(lower,below);
   if(Math.max(above,below)>err){err=Math.max(above,below);split=i;}
  }
  // Every old affine facet/sea crossing was retained in this list. These finite
  // maxima bound the whole continuous strip. Refuse or split instead of pretending
  // omitting one endpoint leaves the two underlying surfaces unchanged.
  if(err>MAX_AFFINE_GUARD)return split>l&&split<h&&layer(a,b,curve,l,split)&&layer(a,b,curve,split,h);
  const x=place(a,b,qa.t),z=place(a,b,qb.t);
  if(!(Math.hypot(x[0]-z[0],x[1]-z[1])>.00008))return false;
  maxAffineGuard=Math.max(maxAffineGuard,upper,lower);
  const f=b0-lower,g=b1-lower,u=u0+upper,v=u1+upper;
  vertex(x[0],f,x[1]);vertex(z[0],g,z[1]);vertex(x[0],u,x[1]);
  vertex(x[0],u,x[1]);vertex(z[0],g,z[1]);vertex(z[0],v,z[1]);
  count++;
  return count*2<=TRIANGLE_CAP;
 }
 for(const row of traces)for(let j=1;j<row.points.length;j++){
  const a=row.points[j-1],b=row.points[j],x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]);
  const owners=ground.flatMap(f=>{
   if(f.every(p=>p[0]<x0)||f.every(p=>p[0]>x1)||f.every(p=>p[2]<z0)||f.every(p=>p[2]>z1))return [];
   const span=intersectFace(a,b,f);return span?[span]:[];
  });
  if(!owners.length)return stop('no intersected old receiver facet',[...row.ij,j,...a,...b]);
  const edges=[0,...owners.flatMap(f=>[f.lo,f.hi]).filter(x=>x>EPS&&x<1-EPS).sort((a,b)=>a-b),1];
  const cuts=edges.filter((t,i)=>i===0||t-edges[i-1]>EPS);
  if(cuts.at(-1)!==1)cuts[cuts.length-1]=1;
  let before:number|undefined;
  const curve:Knot[]=[];
  for(let k=1;k<cuts.length;k++){
   const l=cuts[k-1],h=cuts[k],mid=(l+h)/2,f=owners.filter(g=>g.lo<mid+EPS&&g.hi>mid-EPS);
   if(!f.length)return stop('no old covering receiver interval',[...row.ij,j,l,h,...a,...b,...owners.flatMap(v=>[v.lo,v.hi])]);
   const yl=mix(f[0].y0,f[0].y1,l),yh=mix(f[0].y0,f[0].y1,h);
   if((before!==undefined&&Math.abs(before-yl)>1e-6)||f.some(g=>Math.abs(mix(g.y0,g.y1,l)-yl)>1e-6||Math.abs(mix(g.y0,g.y1,h)-yh)>1e-6))
    return stop('incompatible existing old receiver limits',[...row.ij,j,l,h,yl,yh,before??NaN]);
   // Keep even a tiny old facet in validation. It need not emit a degenerate
   // GPU triangle, but it still constrains the continuous envelope.
   if(k===1)curve.push({t:l,y:yl});
   const cross=l+(OCEAN_Y-yl)/(yh-yl)*(h-l);
   if(cross>l&&cross<h)curve.push({t:cross,y:OCEAN_Y});
   curve.push({t:h,y:yh});before=yh;
  }
  if(!layer(a,b,curve,0,curve.length-1))return stop('seat bound or finite triangle budget',[...row.ij,j,curve.length,count]);

 }
 const positions=Float32Array.from(p);
 if(!count||positions.some(v=>!Number.isFinite(v)))return stop('empty or non-finite typed seat');
 let maximumF32Shift=0;
 for(let i=0;i<p.length;i++)maximumF32Shift=Math.max(maximumF32Shift,Math.abs(p[i]-positions[i]));
 for(let i=0;i<positions.length;i+=18)
  if(positions[i]===positions[i+3]&&positions[i+2]===positions[i+5]||!(positions[i+7]>positions[i+1]))return stop('typed float degenerate face',[i]);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.length/3*2),2));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return {geometry,positions,triangleCount:count*2,intervals:count,maximumF32Shift,maxAffineGuard,bounds:geometry.boundingBox!.clone().translate(new T.Vector3(...ORIGIN))};
}
/** Detached material preview, born unarmed. Native late-queue/RGBA and retained owners still required
 * before ever enabling this value; no controller/mount/resolver is supplied here. */
export function disabledStockClearMaterial(stock:T.ShaderMaterial){
 const key='montagueClearOnlyAllowed',H='#include <logdepthbuf_fragment>',C='#include <colorspace_fragment>',vertex='gl_Position=projectionMatrix*viewMatrix*w;';
 if(stock.transparent||stock.side!==T.DoubleSide||!stock.depthWrite||!stock.depthTest||!stock.colorWrite||
  stock.uniformsGroups.length||stock.vertexShader.split(vertex).length!==2||stock.fragmentShader.split(H).length!==2||stock.fragmentShader.split(C).length!==2||
  !stock.fragmentShader.trimEnd().endsWith(C+'\n}')||stock.fragmentShader.includes(key)||stock.fragmentShader.includes('gl_FragDepth')||
  key in stock.uniforms)return;
 const bridge=Object.create(stock,{uniforms:{value:{}}}) as T.ShaderMaterial;
 const m=new T.ShaderMaterial().copy(bridge);
 m.uniforms={...stock.uniforms,[key]:{value:0}};
 // Keep original world position for the existing curtain shade, but project the
 // local frame before absolute world float rounding can collapse short faces.
 m.vertexShader=stock.vertexShader.replace(vertex,'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);');
 m.fragmentShader='uniform highp float '+key+';\n'+stock.fragmentShader.replace(H,'if('+key+'!=1.)discard;\n '+H)
  .replace(C,C+'\n gl_FragDepth=1.0;');
 m.name='Montague pinned legacy-contour sky seat (detached)';
 m.depthFunc=T.EqualDepth;m.depthWrite=false;m.allowOverride=false;
 return m;
}
