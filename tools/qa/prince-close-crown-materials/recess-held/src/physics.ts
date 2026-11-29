import * as T from 'three';
import {branchedCrown} from '../upstream/woodland-volume-geometry.ts';
import {normalizeFreshCrown} from '../upstream/bounded-crown.mts';
export type V=readonly [number,number,number];
export type Row=readonly [number,number,number,number,number,number,number];
export const sat=(x:number)=>Math.max(0,Math.min(1,x));
export function sm(a:number,b:number,v:number){const q=sat((v-a)/(b-a));return q*q*(3-2*q)}
const fract=(n:number)=>n-Math.floor(n);
export function sprig(x:number,y:number,needle:boolean,seed:number){
 let mask=0;
 for(let i=0;i<6;i++){
  const flip=2*(i%2)-1,q=fract(Math.sin(i*11.44+seed*91.3)*1237.32),cy=-.69+i*.258+(q-.5)*.093,w=(1-i*.086)*(.64+.35*q);
  const a=x-flip*(.195+.098*q)*w,b=y-cy,ang=flip*(.35+.41*q),t=Math.sin(ang),s=Math.cos(ang);
  const u=(a*s+b*t)/((needle?.429:.39)*w),v=(-a*t+b*s)/(needle?.105:.171+q*.054);
  const d=u*u+v*v+(needle?0:.015*Math.sin(u*21+v*13+seed*6)+.021*Math.sin(v*16-u*9));
  mask=Math.max(mask,1-sm(.69,1.10,d));
 }
 return Math.max(mask,1-sm(.77,1.12,((x-(seed-.5)*.13)/.16)**2+((y-.63)/.29)**2));
}
export type Tri={a:V,e:V,f:V,uv:readonly number[],b:V,c:V,role:number,kind:number,seed:number};
type Group={min:V;max:V;child?:readonly [Group,Group];tri?:Tri[]};
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export function literalTri(a:V,b:V,c:V,uv:readonly number[],role:number,kind:number,seed:number){
 return {a,e:sub(b,a),f:sub(c,a),uv,b,c,role,kind,seed};
}
function node(tri:Tri[]):Group{
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const q of tri)for(let k=0;k<3;k++){
  lo[k]=Math.min(lo[k],q.a[k],q.b[k],q.c[k]);hi[k]=Math.max(hi[k],q.a[k],q.b[k],q.c[k]);
 }
 const min=lo as unknown as V,max=hi as unknown as V;
 if(tri.length<=8)return {min,max,tri};
 const d=hi.map((n,i)=>n-lo[i]),k=d.indexOf(Math.max(...d));
 tri.sort((a,b)=>(a.a[k]+a.b[k]+a.c[k])-(b.a[k]+b.b[k]+b.c[k]));
 const m=tri.length>>1;return {min,max,child:[node(tri.slice(0,m)),node(tri.slice(m))]};
}
function hitsBox(g:Group,o:V,d:V,min:number,max:number){
 for(let i=0;i<3;i++){
  if(Math.abs(d[i])<1e-10){if(o[i]<g.min[i]||o[i]>g.max[i])return false;continue;}
  const a=(g.min[i]-o[i])/d[i],b=(g.max[i]-o[i])/d[i];
  min=Math.max(min,Math.min(a,b));max=Math.min(max,Math.max(a,b));
  if(min>max)return false;
 }
 return true;
}
type Hit={t:number;role:number;kind:number;alpha:number};
export function treeRay(tri:Tri[]){
 const tree=node(tri.slice());
 function nearest(o:V,d:V,min:number,max:number,exclude=-1,onlyFullLeaf=false){
  let best:Hit|undefined;
  function find(g:Group){
   if(!hitsBox(g,o,d,min,max))return;
   if(g.child){find(g.child[0]);find(g.child[1]);return;}
   const [dx,dy,dz]=d,[ox,oy,oz]=o;
   for(const q of g.tri!){
    if(q.role===exclude||onlyFullLeaf&&q.kind<=0)continue;
    const [x,y,z]=q.e,[u,v,w]=q.f;
    const S=dy*w-dz*v,T=dz*u-dx*w,U=dx*v-dy*u;
    const det=x*S+y*T+z*U;if(Math.abs(det)<1e-10)continue;
    const b=1/det,X=ox-q.a[0],Y=oy-q.a[1],Z=oz-q.a[2],p=(X*S+Y*T+Z*U)*b;
    if(p<0||p>1)continue;
    const F=Y*z-Z*y,G=Z*x-X*z,H=X*y-Y*x,qv=(dx*F+dy*G+dz*H)*b;
    if(qv<0||p+qv>1)continue;
    const t=(u*F+v*G+w*H)*b;if(t<min||t>=max)continue;
    let alpha=1;
    if(q.kind>0){
     const [a,b,c,d,e,f]=q.uv,uvX=a+(c-a)*p+(e-a)*qv,uvY=b+(d-b)*p+(f-b)*qv;
     alpha=sprig(uvX,uvY,q.kind>=1.5,q.seed);
    }
    if(alpha<.055||onlyFullLeaf&&alpha<.82)continue;
    best={t,role:q.role,kind:q.kind,alpha};max=t;
   }
  }
  find(tree);return best;
 }
 return nearest;
}
export function radiometricCrown(r:Row){
 const [x,,z,h,w,family,tone]=r;
 const g=branchedCrown(family);normalizeFreshCrown(g);
 const p=g.getAttribute('position'),e=g.index!.array,uv=g.getAttribute('uv'),f=g.getAttribute('branchDetail');
 const spin=((Math.imul(Math.floor(x*5),0x45d9f3b)^Math.imul(Math.floor(z*5),0x119de1f3))>>>0)*(2*Math.PI/4294967296);
 const c=Math.fround(Math.cos(spin)),s=Math.fround(Math.sin(spin)),P=(i:number):V=>[
  c*p.getX(i)*w-s*p.getZ(i)*w,p.getY(i)*h,s*p.getX(i)*w+c*p.getZ(i)*w];
 const out:Tri[]=[];
 for(let i=0;i<e.length;i+=3){
  const [a,b,c]=[e[i],e[i+1],e[i+2]],kind=f.getX(a),seed=fract(f.getY(a)*tone*35.71);
  out.push(literalTri(P(a),P(b),P(c),[uv.getX(a),uv.getY(a),uv.getX(b),uv.getY(b),uv.getX(c),uv.getY(c)],Math.min(a,b,c),kind,seed));
 }
 g.dispose();return treeRay(out);
}
export function shadeSite(t:ReturnType<typeof treeRay>,eye:V,dir:V,cardDist:number,sun:V){
 const front=t(eye,dir,.08,cardDist-.20);
 if(!front||front.kind<=0||front.alpha<.82)return;
 const pos=eye.map((x,i)=>x+dir[i]*front.t) as unknown as V;
 const cover=t(pos,sun,.30,36,front.role,true);
 if(!cover||cover.role===front.role)return;
 return {front:front.role,blocker:cover.role,before:cardDist-front.t,depth:cover.t};
}
export function oldCard(r:Row,eye:T.Vector3,sun:T.Vector3){
 const [x,y,z,h,w]=r,stem=new T.Vector3(x,y,z),ray=eye.clone().sub(stem).add(new T.Vector3(0,-h*.5,0)).normalize(),
 right=new T.Vector3(ray.z+.00001,0,-ray.x).normalize(),up=ray.clone().cross(right).normalize(),tilt=sm(.19,.80,ray.y),
 center=stem.clone().add(new T.Vector3(0,h*(.47+.18*tilt),0)),depth=right.clone().cross(up).normalize(),portrait=(1-tilt)*h*1.04+tilt*w,
 exposure=new T.Vector3(right.dot(sun),up.dot(sun),ray.dot(sun));
 return {center,stem,right,up,depth,portrait,exposure,w};
}
