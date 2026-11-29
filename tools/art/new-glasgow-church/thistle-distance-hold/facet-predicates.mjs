/** Detached local-F32 topology veto. Exact input floats, positive-area tolerance explicitly local. */
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cx=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const sum=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const len=a=>Math.hypot(...a);
function triRows(V,E){
 return E.map((r,i)=>{
  const t=r.map(j=>V[j]),e1=sub(t[1],t[0]),e2=sub(t[2],t[0]),cross=cx(e1,e2),A=len(cross);
  if(A<=1e-12)throw Error('Collapsed fixed thin shell');
  return {i,t,e1,e2,N:cross.map(x=>x/A),lo:[0,1,2].map(k=>Math.min(...t.map(p=>p[k]))),hi:[0,1,2].map(k=>Math.max(...t.map(p=>p[k])))};
 });
}
function segment(p,q,b){
 const e=sub(q,p),L=len(e),h=cx(e,b.e2),A=dot(b.e1,h);
 if(Math.abs(A)<1e-16)return false;
 const r=sub(p,b.t[0]),s=cx(r,b.e1),u=dot(r,h)/A,v=dot(e,s)/A,t=dot(b.e2,s)/A;
 return Math.min(u,v,1-u-v)>1e-5&&t*L>2e-8&&(1-t)*L>2e-8;
}
function nearCoplanar(A,B){
 if(Math.abs(dot(A.N,B.N))<1-1e-10||B.t.some(b=>Math.abs(dot(A.N,sub(b,A.t[0])))>1e-9))return false;
 const ax=Math.abs(A.N[0])>=Math.abs(A.N[1])&&Math.abs(A.N[0])>=Math.abs(A.N[2])?0:Math.abs(A.N[1])>=Math.abs(A.N[2])?1:2;
 const x=(ax+1)%3,y=(ax+2)%3;
 const area=(a,b,c)=>(b[x]-a[x])*(c[y]-a[y])-(b[y]-a[y])*(c[x]-a[x]);
 let s=A.t;const w=Math.sign(area(...B.t));
 for(let i=0;i<3;i++){
  if(s.length===0)return false;
  const b=B.t[i],c=B.t[(i+1)%3],u=[];
  for(let j=0;j<s.length;j++){
   const p=s[j],q=s[(j+1)%s.length],a=area(b,c,p)*w,r=area(b,c,q)*w;
   if(a>=0)u.push(p);
   if((a>=0)!==(r>=0))u.push(sum(p,q,a/(a-r)));
  }
  s=u;
 }
 let r=0;for(let i=2;i<s.length;i++)r+=area(s[0],s[i-1],s[i]);
 return Math.abs(r)>.000000000004;
}
export function passesFacets(V,E){
 const t=triRows(V,E);
 for(const a of t)for(const b of t){
  if(b.i<=a.i||a.lo.some((x,j)=>x>b.hi[j]+1e-9||b.lo[j]>a.hi[j]+1e-9))continue;
  if(nearCoplanar(a,b))return false;
  for(let j=0;j<3;j++)if(segment(a.t[j],a.t[(j+1)%3],b)||segment(b.t[j],b.t[(j+1)%3],a))return false;
 }
 return true;
}
