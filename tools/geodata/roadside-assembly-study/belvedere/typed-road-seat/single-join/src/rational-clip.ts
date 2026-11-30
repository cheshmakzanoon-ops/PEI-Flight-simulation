/** Exact closed plan intersections for a small signed F32 road neighbourhood. */
export type XZ=readonly [number,number];
export type Rational=Readonly<{n:bigint;d:bigint}>;
export type R2=readonly [Rational,Rational];
export function need(x:unknown,m:string):asserts x{if(!x)throw new Error(m);}
function gcd(a:bigint,b:bigint){if(a<0n)a=-a;while(b){const z=a%b;a=b;b=z;}return a;}
const zero={n:0n,d:1n};
function q(n:bigint,d=1n):Rational{
 need(d!==0n,'degenerate signed road intersection');
 if(!n)return zero;
 if(d<0n){n=-n;d=-d;}
 const c=gcd(n,d);return {n:n/c,d:d/c};
}
const plus=(a:Rational,b:Rational)=>q(a.n*b.d+b.n*a.d,a.d*b.d);
const minus=(a:Rational,b:Rational)=>q(a.n*b.d-b.n*a.d,a.d*b.d);
const times=(a:Rational,b:Rational)=>q(a.n*b.n,a.d*b.d);
const over=(a:Rational,b:Rational)=>q(a.n*b.d,a.d*b.n);
const sign=(a:Rational)=>a.n>0n?1n:a.n<0n?-1n:0n;
const scale=(x:number)=>{const k=x*1048576;need(Number.isSafeInteger(k),'unsupported signed F32 local lattice');return q(BigInt(k),1048576n);};
const sub2=(a:R2,b:R2):R2=>[minus(a[0],b[0]),minus(a[1],b[1])];
const cross=(a:R2,b:R2)=>minus(times(a[0],b[1]),times(a[1],b[0]));
export const exact=(p:XZ):R2=>[scale(p[0]),scale(p[1])];
export const decimal=(r:Rational)=>Number(r.n)/Number(r.d);
export const coords=(p:R2):XZ=>[decimal(p[0]),decimal(p[1])];
const interp=(a:R2,b:R2,t:Rational):R2=>[
 plus(a[0],times(minus(b[0],a[0]),t)),plus(a[1],times(minus(b[1],a[1]),t)),
];
export function capCross(a:R2,b:R2,c:R2,d:R2){
 const u=sub2(b,a),v=sub2(d,c),r=sub2(c,a),det=cross(u,v);
 const t=over(cross(r,v),det),s=over(cross(r,u),det);
 need(t.n>0n&&t.n<t.d&&s.n>0n&&s.n<s.d,'caps do not meet in both positive segments');
 return {xy:interp(a,b,t),t,s};
}
export function signedTwiceArea(a:readonly R2[]){
 let out=zero;
 for(let i=1;i+1<a.length;i++)out=plus(out,cross(sub2(a[i],a[0]),sub2(a[i+1],a[0])));
 return out;
}
function area(a:readonly R2[]){const r=signedTwiceArea(a);return q(r.n<0n?-r.n:r.n,r.d*2n);}
function intersection(w:readonly R2[],s:readonly R2[]){
 let p=w;const orientation=sign(signedTwiceArea(s));if(!orientation)return zero;
 for(let i=0;i<s.length&&p.length>=3;i++){
  const a=s[i],b=s[(i+1)%s.length],e=sub2(b,a);
  const f=(u:R2)=>cross(e,sub2(u,a));
  const out:R2[]=[];
  let start=p[p.length-1],dv=f(start);
  for(const end of p){
   const de=f(end);
   const ins=sign(dv)*orientation>=0n,ine=sign(de)*orientation>=0n;
   if(ins!==ine)out.push(interp(start,end,over(dv,minus(dv,de))));
   if(ine)out.push(end);
   start=end;dv=de;
  }
  p=out;
 }
 return area(p);
}
export function wholePlan(w:readonly R2[],p:Float32Array,indices?:Uint16Array){
 need(w.length===3&&p.length%3===0&&(!indices||indices.length%3===0),'bad complete road plan extent');
 const W=w.map(coords),x0=Math.min(...W.map(t=>t[0])),x1=Math.max(...W.map(t=>t[0])),
 z0=Math.min(...W.map(t=>t[1])),z1=Math.max(...W.map(t=>t[1]));
 const all=indices?.length??p.length/3;let checked=0,total=zero;
 const intersections:{triangle:number;areaM2:number}[]=[];
 // Padding is only a pre-filter guard for converting the exact rational tip
 // to double; the actual clipping and positive-area test are exact.
 for(let i=0;i<all;i+=3){
  const q0=(indices?.[i]??i)*3,q1=(indices?.[i+1]??i+1)*3,q2=(indices?.[i+2]??i+2)*3;
  const a:XZ=[p[q0],p[q0+2]],b:XZ=[p[q1],p[q1+2]],c:XZ=[p[q2],p[q2+2]];
  if(Math.min(a[0],b[0],c[0])>x1+1e-9||Math.max(a[0],b[0],c[0])<x0-1e-9||
     Math.min(a[1],b[1],c[1])>z1+1e-9||Math.max(a[1],b[1],c[1])<z0-1e-9)continue;
  checked++;
  const hit=intersection(w,[exact(a),exact(b),exact(c)]);
  if(hit.n>0n){total=plus(total,hit);intersections.push({triangle:i/3,areaM2:decimal(hit)});}
 }
 return {faceCount:all/3,boundsChecked:checked,areaM2:decimal(total),intersections};
}
export const exactArea=(p:readonly R2[])=>decimal(area(p));
