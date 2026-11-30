import {ShapeUtils,Vector2}from'three';
import type {Opening}from'./design.ts';
type Trip=readonly[number,number,number];
type Local=Readonly<{u:number;y:number;d:number}>;
type Face=Readonly<{rect:readonly [Trip,Trip,Trip,Trip];surface:readonly [number,number];visibleMin:number;style:number;
 side:number;outward:1|-1;ring:readonly Trip[];apertures:readonly Opening[]}>;
const mk=(u:number,y:number,d=0):Local=>({u,y,d});
const dot=(a:Trip,b:Trip)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const nav=(a:Trip,b:Trip):Trip=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:Trip,b:Trip):Trip=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const area=(a:Local,b:Local,c:Local)=>(b.u-a.u)*(c.y-a.y)-(b.y-a.y)*(c.u-a.u);
type XZ=readonly[number,number];
const xz=(v:Trip):XZ=>[v[0],v[2]];
const det=(a:XZ,b:XZ,c:XZ)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const box=(a:XZ,b:XZ,c:XZ,d:XZ)=>([0,1] as const).every(i=>Math.max(a[i],b[i])>=Math.min(c[i],d[i])-1e-10&&Math.max(c[i],d[i])>=Math.min(a[i],b[i])-1e-10);
function hits(a:XZ,b:XZ,c:XZ,d:XZ){
 return box(a,b,c,d)&&det(a,b,c)*det(a,b,d)<=0&&det(c,d,a)*det(c,d,b)<=0;
}
function inside(p:XZ,r:readonly XZ[]){
 let v=false;
 for(let i=0;i<r.length;i++){
  const [a,b]=[r[i],r[(i+1)%r.length]];
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])v=!v;
 }
 return v;
}
const key=(p:Trip)=>Array.from(new Uint32Array(Float32Array.from(p).buffer)).join(':');
/** Closed wall with inset two-stage beveled cavities. Wall itself uses
 * exact old external four rail words; no replacement roof/porch/door. */
export function portWall(f:Face){
 const [L,TL,TR,R]=f.rect,dx=R[0]-L[0],dz=R[2]-L[2],w=Math.hypot(dx,dz),x=dx/w,z=dz/w;
 if(!Number.isFinite(w)||w<3||w>17||TL[1]-L[1]<5||TR[1]-R[1]<5||f.apertures.length>10)return;
 const n:Trip=[f.outward*z,0,-f.outward*x];
 const T=(u:number)=>TL[1]+(TR[1]-TL[1])*u/w;
 const G=(u:number)=>f.surface[0]+(f.surface[1]-f.surface[0])*u/w;
 const oldUnder=(u:number)=>L[1]+(R[1]-L[1])*u/w;
 const P=(q:Local):Trip=>q.d===0&&q.u===0?[L[0],q.y,L[2]]:q.d===0&&q.u===w?[R[0],q.y,R[2]]:
  [L[0]+x*q.u-n[0]*q.d,q.y,L[2]+z*q.u-n[2]*q.d];
 const box2=(lo:number,hi:number,y:number,t:number,d:number):Local[]=>[mk(lo,y,d),mk(hi,y,d),mk(hi,t,d),mk(lo,t,d)];
 const ring=f.ring.map(xz);
 for(const a of f.apertures){
  if(a.hi-a.lo<.76||a.top-a.bottom<1.10||a.bottom<f.visibleMin+.47||a.bottom<Math.max(oldUnder(a.lo),oldUnder(a.hi))+.24||
     a.top>Math.min(T(a.lo),T(a.hi))-.50||a.lo<.43||a.hi>w-.43)return;
  // Certify the whole convex horizontal cavity support. Other than the
  // exact mouth rail it must neither cross nor touch any measured old
  // perimeter edge. Inward vertices provide the continuous owned side.
  const prism=[mk(a.lo,0,0),mk(a.hi,0,0),mk(a.hi,0,a.depth),mk(a.lo,0,a.depth)].map(p=>xz(P(p)));
  if(!prism.slice(2).every(q=>inside(q,ring))||ring.some((q,j)=>j!==f.side&&prism.some((a,i)=>hits(a,prism[(i+1)%4],q,ring[(j+1)%ring.length]))))return;
 }
 const outline=[mk(0,L[1]),mk(w,R[1]),mk(w,TR[1]),mk(0,TL[1])];
 const mouths=f.apertures.map(o=>box2(o.lo,o.hi,o.bottom,o.top,0));
 const holes=mouths.map(q=>[q[0],q[3],q[2],q[1]]);
 const ls=[...outline,...holes.flat()];
 const xy=(s:readonly Local[])=>s.map(p=>new Vector2(p.u,p.y));
 const tri=ShapeUtils.triangulateShape(xy(outline),holes.map(xy));
 // Earcut can collapse aligned vertices from separate rectangular openings.
 // Thread each literal original local node back through that straight edge
 // before making physical reveals; share each F32 endpoint, not an epsilon weld.
 const faceTri:number[][]=[];
 for(const t of tri){
  let did=false;
  for(let j=0;j<3;j++){
   const a=ls[t[j]],b=ls[t[(j+1)%3]];
   if(a.y!==b.y||a.u===b.u)continue;
   const mids=ls.flatMap((x,i)=>x.y===a.y&&x.u>Math.min(a.u,b.u)&&x.u<Math.max(a.u,b.u)?[i]:[])
    .sort((s,t)=>Math.sign(b.u-a.u)*(ls[s].u-ls[t].u));
   if(!mids.length)continue;
   if(did)return;did=true;
   const v=[t[j],...mids,t[(j+1)%3]];
   for(let i=1;i<v.length;i++)faceTri.push([v[i-1],v[i],t[(j+2)%3]]);
  }
  if(!did)faceTri.push(t);
 }
 if(faceTri.length!==2+6*f.apertures.length)return;
 const g={p:[] as number[],n:[] as number[],face:[] as number[],join:[] as number[]};
 let skin=0,cover=0,roundOut=0,roundError=0;
 const roleCounts=Array.from({length:6},()=>0);
 function emit(a:Local,b:Local,c:Local,role:number,back?:readonly Local[]){
  const normalCross=cross(nav(P(b),P(a)),nav(P(c),P(a))),scale=Math.hypot(...normalCross);
  if(!(scale>1e-8))throw Error('degenerate emitted authored facet');
  const ord=f.outward===1?[a,b,c]:[a,c,b],sg=f.outward;
  const [A,B,C]=ord.map(q=>Float32Array.from(P(q)));
  const F=(t:Float32Array):Trip=>[t[0],t[1],t[2]];
  const nF:Trip=[sg*normalCross[0]/scale,sg*normalCross[1]/scale,sg*normalCross[2]/scale];
  if(dot(cross(nav(F(B),F(A)),nav(F(C),F(A))),nF)<=0)throw Error('F32 emitted face reversed');
  for(let i=0;i<3;i++){
   const q=ord[i],body=P(q),bp=F([A,B,C][i]);
   const out=dot(nav(bp,L),n);
   roundOut=Math.max(roundOut,out);
   roundError=Math.max(roundError,Math.abs(out+q.d));
   if(q.d<0||roundOut>.00016||roundError>.00016)throw Error('signed old wall extent exceeded');
   g.p.push(...bp);g.n.push(...nF);
   g.face.push(q.u,q.y-G(q.u),T(q.u)-q.y,8*f.style+role);
   g.join.push(...(back?[q.u-back[0].u,q.y-back[0].y,back[1].u-back[0].u,back[3].y-back[0].y]:
    [w,f.side,0,0]));
  }
  cover+=Math.abs(area(a,b,c))*.5;
  roleCounts[role]++;
 }
 for(const [i,j,k]of faceTri){
  const a=ls[i],b=ls[j],c=ls[k],s=area(a,b,c);
  if(Math.abs(s)<1e-10)return;
  if(s<0)emit(a,b,c,0);
  else emit(a,c,b,0);
  skin+=Math.abs(s)*.5;
 }
 for(const [i,o]of f.apertures.entries()){
  const mid=.055+(.009*f.style),fl=.056+(.003*f.style);
  const a=mouths[i],b=box2(o.lo+fl,o.hi-fl,o.bottom+.046,o.top-.053,mid),
   c=box2(o.lo+fl+.019,o.hi-fl-.019,o.bottom+.073,o.top-.073,o.depth);
  const reveal=(p:readonly Local[],q:readonly Local[],role:number)=>{
   for(let j=0;j<4;j++){
    const k=(j+1)%4;
    emit(p[k],p[j],q[j],role);emit(p[k],q[j],q[k],role);
   }
  };
  reveal(a,b,1);reveal(b,c,2);
  const plate=2+o.leaves;
  emit(c[0],c[3],c[2],plate,c);emit(c[0],c[2],c[1],plate,c);
 }
 const old=w*(TL[1]+TR[1]-L[1]-R[1])*.5;
 const open=f.apertures.reduce((a,o)=>a+(o.hi-o.lo)*(o.top-o.bottom),0);
 if(Math.abs(skin+open-old)>1e-8||Math.abs(cover-old)>1e-8||g.p.length/9!==2+24*f.apertures.length)return;
 const exterior=outline.map(q=>key(P(q)));
 const edge=(a:string,b:string)=>a<b?[a+'|'+b,1] as const:[b+'|'+a,-1] as const;
 const outer=new Set(exterior.map((a,i)=>edge(a,exterior[(i+1)%4])[0]));
 const uses=new Map<string,[number,number]>();
 for(let i=0;i<g.p.length;i+=9){
  const lane=[0,3,6].map(k=>key(g.p.slice(i+k,i+k+3) as unknown as Trip));
  if(new Set(lane).size!==3)return;
  for(let k=0;k<3;k++){
   const [id,dir]=edge(lane[k],lane[(k+1)%3]),v=uses.get(id)??[0,0];v[0]++;v[1]+=dir;uses.set(id,v);
  }
 }
 if([...outer].some(p=>uses.get(p)?.[0]!==1)||[...uses].some(([id,v])=>outer.has(id)?v[0]!==1:v[0]!==2||v[1]!==0))return;
 const data=Object.freeze({p:Float32Array.from(g.p),n:Float32Array.from(g.n),face:Float32Array.from(g.face),join:Float32Array.from(g.join)});
 return Object.freeze({data,triangles:g.p.length/9,width:w,originalPlaneAreaM2:old,apertureM2:open,projectedHullAreaM2:cover,
  exactBoundaryWords:Object.freeze(exterior),insideMatchedEdges:uses.size-4,maxRoundedOutwardM:roundOut,maxQuantizationM:roundError,
  roles:Object.freeze(roleCounts),eave:Object.freeze([TL[1],TR[1]]),grade:Object.freeze([...f.surface])});
}
