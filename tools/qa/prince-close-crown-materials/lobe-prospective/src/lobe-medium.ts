import {branchedCrown} from '../upstream/woodland-volume-geometry.ts';
import {normalizeFreshCrown} from '../upstream/bounded-crown.mts';
import {sprig,sm,sat,type V,type Row} from './physics.ts';
import {leafFragment} from '../upstream/stock-crown-program.ts';
const N=32,S=N*N*N,MM=.29,L=.55;
const inv=(i:number,j:number,k:number)=>i+N*(j+N*k);
const G=[1,4,6,4,1];
const fract=(n:number)=>n-Math.floor(n);
const bary=[[1/3,1/3],[.17,.17],[.65,.17],[.17,.65]] as const;
function blur(raw:Float64Array,axis:number){
 const out=new Float64Array(S),stride=[1,N,N*N][axis];
 for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const at=[i,j,k][axis],w=inv(i,j,k);let p=0;
  for(let h=-2;h<=2;h++)if(at+h>=0&&at+h<N)p+=raw[w+h*stride]*G[h+2];
  out[w]=p/16;
 }
 return out;
}
export function prescribedVolume(raw:Float64Array,w:number,h:number){
 if(raw.length!==S||!(w>0&&h>0))throw Error('Invalid fixed canopy medium');
 for(let i=0;i<raw.length;i++)if(!Number.isFinite(raw[i])||raw[i]<0)throw Error('Nonphysical opacity');
 return {raw,w,h};
}
export function medium(r:Row){
 const [x,,z,h,w,family,tone]=r,d=branchedCrown(family);normalizeFreshCrown(d);
 const p=d.getAttribute('position'),e=d.index!.array,uv=d.getAttribute('uv'),a=d.getAttribute('branchDetail');
 const spin=((Math.imul(Math.floor(x*5),0x45d9f3b)^Math.imul(Math.floor(z*5),0x119de1f3))>>>0)*(2*Math.PI/4294967296);
 const C=Math.fround(Math.cos(spin)),S0=Math.fround(Math.sin(spin)),F=(i:number):number[]=>[
  (C*p.getX(i)-S0*p.getZ(i))*w,p.getY(i)*h,(S0*p.getX(i)+C*p.getZ(i))*w];
 let area=0;let raw=new Float64Array(S);
 for(let j=0;j<e.length;j+=3){
  const [a0,b,c]=[e[j],e[j+1],e[j+2]],kind=a.getX(a0),seed=fract(a.getY(a0)*tone*35.71);
  if(kind<=0)continue;
  const A=F(a0),B=F(b).map((v,i)=>v-A[i]),C=F(c).map((v,i)=>v-A[i]);
  const mass=Math.hypot(B[1]*C[2]-B[2]*C[1],B[2]*C[0]-B[0]*C[2],B[0]*C[1]-B[1]*C[0])*.5;
  for(const [u,v]of bary){
   const uvX=uv.getX(a0)+(uv.getX(b)-uv.getX(a0))*u+(uv.getX(c)-uv.getX(a0))*v,
    uvY=uv.getY(a0)+(uv.getY(b)-uv.getY(a0))*u+(uv.getY(c)-uv.getY(a0))*v;
   const oa=.25*mass*sprig(uvX,uvY,kind>=1.5,seed);if(oa<=0)continue;
   const [x,y,z]=A.map((v0,k)=>v0+B[k]*u+C[k]*v),X=(x/w+.5)*N-.5,Y=y/h*N-.5,Z=(z/w+.5)*N-.5;
   const i0=Math.floor(X),j0=Math.floor(Y),k0=Math.floor(Z),fx=X-i0,fy=Y-j0,fz=Z-k0;
   for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){
    const i=i0+a,j=j0+b,k=k0+c;if(i<0||i>=N||j<0||j>=N||k<0||k>=N)continue;
    raw[inv(i,j,k)]+=oa*(a?fx:1-fx)*(b?fy:1-fy)*(c?fz:1-fz);
   }
   area+=oa;
  }
 }
 for(let q=0;q<2;q++)for(let i=0;i<3;i++)raw=blur(raw,i);
 const cell=(w/N)**2*(h/N);
 for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const id=inv(i,j,k);
  if(Math.hypot((i+.5)/N-.5,(k+.5)/N-.5)>.5)raw[id]=0;else raw[id]/=cell;
 }
 d.dispose();return {...prescribedVolume(raw,w,h),area};
}
type Medium=ReturnType<typeof prescribedVolume>;
function sample(M:Medium,x:number,y:number,z:number){
 if(y<=0||y>=M.h||x*x+z*z>=M.w*M.w*.25)return 0;
 const u=(x/M.w+.5)*N-.5,v=y/M.h*N-.5,w=(z/M.w+.5)*N-.5;
 const i=Math.floor(u),j=Math.floor(v),k=Math.floor(w);
 if(i<0||i>=N-1||j<0||j>=N-1||k<0||k>=N-1)return 0;
 const at=inv(i,j,k),q=u-i,r=v-j,s=w-k,p=M.raw;
 const a=p[at]*(1-q)+p[at+1]*q,b=p[at+N]*(1-q)+p[at+N+1]*q,
 c=p[at+N*N]*(1-q)+p[at+N*N+1]*q,d=p[at+N*N+N]*(1-q)+p[at+N*N+N+1]*q;
 return (a*(1-r)+b*r)*(1-s)+(c*(1-r)+d*r)*s;
}
function interval(M:Medium,o:V,d:V,start:number,end:number){
 for(let i=0;i<3;i++){
  const a=i===1?0:-M.w/2,b=i===1?M.h:+M.w/2;
  if(Math.abs(d[i])<1e-10){if(o[i]<a||o[i]>b)return;continue;}
  const lo=(a-o[i])/d[i],hi=(b-o[i])/d[i];
  start=Math.max(start,Math.min(lo,hi));end=Math.min(end,Math.max(lo,hi));
 }
 return end>start?[start,end] as const:undefined;
}
const cs=Math.cos(40*Math.PI/180),sn=Math.sin(40*Math.PI/180);
const sky:readonly V[]=[[0,1,0],[sn,cs,0],[-sn,cs,0],[0,cs,sn],[0,cs,-sn]];
function integral(M:Medium,o:V,d:V,start:number,end:number,firstCross=false){
 const r=interval(M,o,d,start,end);if(!r)return {q:0,t:-1};
 let q=0,t=-1;
 for(let p=r[0];p<r[1];p+=MM){
  const n=Math.min(p+MM,r[1]),m=(p+n)*.5;
  q+=(n-p)*L*sample(M,o[0]+m*d[0],o[1]+m*d[1],o[2]+m*d[2]);
  if(firstCross&&t<0&&q>.19)t=m;
 }
 return {q,t};
}
export function recessStrength(M:Medium,eye:V,d:V,cardDistance:number){
 const front=integral(M,eye,d,.08,cardDistance-.30,true);
 if(front.t<0||front.q<=.29)return 0;
 const p=eye.map((a,i)=>a+front.t*d[i]) as unknown as V;
 let shadow=0;
 for(const k of sky){
  const a=integral(M,p,k,.50,36).q;
  shadow+=(1-Math.exp(-a))*.20;
 }
 return sm(.29,.92,front.q)*sm(.10,.49,shadow);
}
export const originalAmbientAt=(old:number,confidence:number)=>old*(1-.175*sat(confidence));
/** A dormant shader recipe, not a game integration or a GPU atlas. */
export function dormantAmbientStatement(provenLobeAuthority:string){
 const line='float ambient=1.-.090*(1.-smoothstep(.05,.74,uv.y))*(1.-param.y);';
 if(leafFragment.split(line).length!==2||!/^[_a-z][_a-z0-9]*$/i.test(provenLobeAuthority))throw Error('Unknown source')
 return leafFragment.replace(line,line+'\n ambient*=1.-.175*clamp('+provenLobeAuthority+',0.,1.);');
}
