/** Independent source-only geometric façade direction estimate.
 * This does not select actual doors, identify occupants or verify walkable access. */
export type P=Readonly<{x:number;z:number}>;
export type Box=readonly [number,number,number,number];
export type Segment=Readonly<{a:P;b:P;ordinal:number;paved:boolean;deck:boolean}>
export type Footprint=Readonly<{id:string;ring:readonly P[]}>
export type Estimate=Readonly<{edge:number;ordinal:number;nearM:number;farM:number;aligned:number;modeled:true}>;
const lerp=(a:P,b:P,t:number):P=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const d=(a:P,b:P)=>Math.hypot(a.x-b.x,a.z-b.z);
const cross=(a:P,b:P,p:P)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);
const finite=(p:P)=>Number.isFinite(p.x)&&Number.isFinite(p.z);
const dot=(a:P,b:P)=>a.x*b.x+a.z*b.z;
const delta=(a:P,b:P):P=>({x:a.x-b.x,z:a.z-b.z});
const validLoop=(ring:readonly P[])=>{
 if(ring.length<4||ring.length>24||ring.some(p=>!finite(p)))return;
 const origin=ring[0];
 let area=0;
 for(let i=1;i<ring.length-1;i++)area+=cross(origin,ring[i],ring[i+1]);
 return Math.abs(area)>12?Math.sign(area):undefined;
};
const feet=(p:P,a:P,b:P)=>{
 const u=delta(b,a),n=dot(u,u),v=delta(p,a);if(!(n>=.2))return;
 const q=dot(u,v)/n,t=Math.min(1,Math.max(0,q)),to=lerp(a,b,t),arm=d(to,p);
 return {q,to,arm};
};
function segmentInterior(a:P,b:P,p:P,q:P){
 const dc=cross(a,b,p),dd=cross(a,b,q),da=cross(p,q,a),db=cross(p,q,b);
 const epsilon=.001;
 if((Math.abs(dc)<=epsilon&&Math.abs(dd)<=epsilon)){
  const l=Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z));
  const dimension=Math.abs(a.x-b.x)>Math.abs(a.z-b.z)?'x':'z';
  const base=Math.max(Math.min(a[dimension],b[dimension]),Math.min(p[dimension],q[dimension]));
  const end=Math.min(Math.max(a[dimension],b[dimension]),Math.max(p[dimension],q[dimension]));
  return l>epsilon&&end-base>epsilon;
 }
 return (dc>epsilon&&dd< -epsilon||dc< -epsilon&&dd>epsilon)&&
   (da>epsilon&&db< -epsilon||da< -epsilon&&db>epsilon);
}
function hits(p:P,q:P,ring:readonly P[]){
 // Ignore exactly the first half metre outside the sampled wall; no
 // category if another actual footprint blocks the open street corridor.
 const a=lerp(p,q,Math.min(.24,.50/d(p,q)));
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const xs=ring[i],vs=ring[j];
  if(segmentInterior(a,q,vs,xs))return true;
  if((xs.z>a.z)!==(vs.z>a.z)&&a.x<(vs.x-xs.x)*(a.z-xs.z)/(vs.z-xs.z)+xs.x)inside=!inside;
 }
 return inside;
}
type Stable={q:P;metres:number;cos:number;ordinal:number;approach:P;segment:Segment};
const closing=(a:P,b:P,p:P,q:P)=>{
 const order=(x:number,k:number,l:number)=>x>=Math.min(k,l)-.001&&x<=Math.max(k,l)+.001;
 const on=(k:P,v:P,s:P)=>Math.abs(cross(k,v,s))<.001&&order(s.x,k.x,v.x)&&order(s.z,k.z,v.z);
 return segmentInterior(a,b,p,q)||on(a,b,p)||on(a,b,q)||on(p,q,a)||on(p,q,b);
};
function insideClosed(p:P,loop:readonly P[]){
 let within=false;
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const a=loop[i],b=loop[j];
  if(Math.abs(cross(a,b,p))<.001&&p.x>=Math.min(a.x,b.x)-.001&&p.x<=Math.max(a.x,b.x)+.001&&
   p.z>=Math.min(a.z,b.z)-.001&&p.z<=Math.max(a.z,b.z)+.001)return true;
  if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)within=!within;
 }
 return within;
}
function contacts(l:readonly P[],r:readonly P[]){
 if(l.some(p=>insideClosed(p,r))||r.some(p=>insideClosed(p,l)))return true;
 for(let i=0;i<l.length;i++)for(let j=0;j<r.length;j++)if(closing(l[i],l[(i+1)%l.length],r[j],r[(j+1)%r.length]))return true;
 return false;
}
const bothRays=(p:P,q:P,a:Stable,b:Stable,t:P)=>{
 const trim=(x:P,y:P)=>lerp(x,y,Math.min(.24,.65/d(x,y)));
 const wing=(x:P,c:number):P=>({x:x.x+t.x*c,z:x.z+t.z*c});
 const loop=[wing(trim(p,a.q),-.26),wing(trim(q,b.q),.26),wing(b.q,.26),wing(a.q,-.26)];
 const turn=loop.map((x,i)=>cross(x,loop[(i+1)%4],loop[(i+2)%4]));
 return turn.every(x=>x>.001)||turn.every(x=>x<-.001)?loop:undefined;
};
const closeSegment=(a:Stable,b:Stable)=>{
 if(a.segment===b.segment)return true;
 const segA=a.segment,segB=b.segment;
 if(Math.min(...[segA.a,segA.b].flatMap(x=>[segB.a,segB.b].map(y=>d(x,y))))>.002)return false;
 return dot(a.approach,b.approach)/(Math.hypot(a.approach.x,a.approach.z)*Math.hypot(b.approach.x,b.approach.z))>.94;
};
const priority=(s:Stable)=>s.metres+7*(1-s.cos);
function probe(p:P,n:P,edgeT:P,segments:readonly Segment[]){
 const best=new Map<number,Stable>();
 for(const s of segments){
  if(s.deck||!s.paved||!finite(s.a)||!finite(s.b)||!Number.isInteger(s.ordinal)||s.ordinal<0)continue;
  const a=feet(p,s.a,s.b);
  if(!a||a.arm<2.4||a.arm>48||a.q<-.024||a.q>1.024)continue;
  const dir=delta(a.to,p),cos=dot(n,dir)/a.arm,road=delta(s.b,s.a);
  if(cos<.74||Math.abs(dot(edgeT,road))/Math.hypot(road.x,road.z)<.69)continue;
  const v={q:a.to,metres:a.arm,cos,ordinal:s.ordinal,approach:road,segment:s};
  const old=best.get(v.ordinal);
  if(!old||priority(v)<priority(old))best.set(v.ordinal,v);
 }
 return best;
}
/** Output can say the plane generally faces a mapped public road, never
 * that a doorway or any opening is there. Ambiguous, courtyard and blocked cases
 * are silent, even if another use might find their placement acceptable. */
export function estimateFrontage(row:Footprint,roads:readonly Segment[],neighbors:readonly Footprint[]):Estimate|undefined{
 const pp=row.ring,w=validLoop(pp);
 if(!w||roads.length>1024||neighbors.length>256)return;
 const options:Estimate[]=[];
 for(let i=0;i<pp.length;i++){
  const a=pp[i],b=pp[(i+1)%pp.length],length=d(a,b);
  if(length<4.5||length>80)continue;
  const t={x:(b.x-a.x)/length,z:(b.z-a.z)/length},n={x:w*t.z,z:-w*t.x};
  const x=lerp(a,b,.30),y=lerp(a,b,.70);
  const p=probe(x,n,t,roads),q=probe(y,n,t,roads);
  for(const [id,u] of p){
   const v=q.get(id);
   if(!v||Math.min(u.cos,v.cos)<.78||Math.abs(u.metres-v.metres)>7.2)continue;
   if(!closeSegment(u,v))continue;
   const corridor=bothRays(x,y,u,v,t);
   if(!corridor||contacts(corridor,pp)||hits(x,u.q,pp)||hits(y,v.q,pp))continue;
   if(neighbors.some(other=>other.id!==row.id&&other.ring.length>=3&&contacts(corridor,other.ring)))continue;
   options.push({edge:i,ordinal:id,nearM:Math.min(u.metres,v.metres),farM:Math.max(u.metres,v.metres),
    aligned:Math.min(u.cos,v.cos),modeled:true});
  }
 }
 const score=(o:Estimate)=>(o.nearM+o.farM)/2+15*(1-o.aligned);
 options.sort((a,b)=>score(a)-score(b)||a.edge-b.edge||a.ordinal-b.ordinal);
 if(!options.length)return;
 const best=options[0],other=options.find(x=>x.edge!==best.edge||x.ordinal!==best.ordinal);
 if(other&&score(other)-score(best)<Math.max(4,score(best)*.30))return;
 return best;
}
