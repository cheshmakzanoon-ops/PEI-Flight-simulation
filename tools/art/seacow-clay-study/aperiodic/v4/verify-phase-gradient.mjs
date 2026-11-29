import assert from 'node:assert/strict';
import test from 'node:test';

const fract=x=>x-Math.floor(x);
const mix=(a,b,c)=>a*(1-c)+b*c;
function hash(a){
 const t=a.map((x,k)=>fract(x*[.10383,.11903,.13732][k]));
 const dot=t.reduce((s,v,i)=>s+v*(t[[2,0,1][i]]+19.456),0);
 const [x,y,z]=t.map(v=>v+dot);
 return fract((x+y)*z);
}
function differential(q){
 const i=q.map(Math.floor), f=q.map(fract), h=f.map(v=>v*v*(3-2*v)), ds=f.map(v=>6*v*(1-v));
 const corners=layer=>[[0,0],[1,0],[0,1],[1,1]].map(([x,y])=>hash([i[0]+x,i[1]+y,i[2]+layer]));
 const a=corners(0),b=corners(1),k=a.map((v,j)=>mix(v,b[j],h[2])),z=b.map((v,j)=>v-a[j]);
 const lo=mix(k[0],k[1],h[0]),hi=mix(k[2],k[3],h[0]);
 return [mix(lo,hi,h[1]),ds[0]*mix(k[1]-k[0],k[3]-k[2],h[1]),ds[1]*(hi-lo),
     ds[2]*mix(mix(z[0],z[1],h[0]),mix(z[2],z[3],h[0]),h[1])];
}
const phaseValue=(q,key,k)=>q[0]+.069*q[1]+1.41*(differential([q[0]*.047,q[1]*.147,q[2]*.079])[0]-.5)
 +.98*(differential([q[0]*.11+3.17,q[1]*.29+4.14,q[2]*.101+18.1])[0]-.5)
 -(.21+.79*key)*(differential([q[0]*.23,q[1]*.14,q[2]*.12])[0]-.5)-.14*Math.sin(q[1]*.31+6.283*k);
function phaseGradient(q,key,k){
 const w=[.23,.14,.12],l=[.047,.147,.079],d=[.11,.29,.101],p=[3.17,4.14,18.1];
 const wD=differential(q.map((x,i)=>x*w[i])),lD=differential(q.map((x,i)=>x*l[i])),dD=differential(q.map((x,i)=>x*d[i]+p[i]));
 return w.map((u,i)=>[1,.069,0][i]+1.41*lD[i+1]*l[i]+.98*dD[i+1]*d[i]
     -(.21+.79*key)*wD[i+1]*u - (i===1?.0434*Math.cos(q[1]*.31+6.283*k):0));
}
function gradient(fn,pt,d){
 return pt.map((v,i)=>(fn(pt.map((u,j)=>u+(j===i?d:0)))-fn(pt.map((u,j)=>u-(j===i?d:0))))/(2*d));
}
test('analytic trilinear phase derivatives match independent finite differences',()=>{
 let worst=0;
 for(let k=0;k<500;k++){
  const pt=[Math.cos(k*.1393)*199,Math.sin(k*.3773)*35,Math.sin(k*.55345)*18];
  const A=differential(pt).slice(1), B=gradient(p=>differential(p)[0],pt,.000005);
  for(let i=0;i<3;i++)worst=Math.max(worst,Math.abs(A[i]-B[i]));
 }
 assert.ok(worst<.00001,worst);
});
test('even at integer lattice faces the cubic loss has zero derivative in the crossing axis',()=>{
 const a=[-3,5.128,6.11],b=differential(a),c=gradient(q=>differential(q)[0],a,.000003);
 assert.equal(Math.abs(b[1]),0);
 assert.ok(Math.abs(c[0])<.000005);
});
test('signed runoff warp screening includes the lateral and vertical centre drift',()=>{
 let worst=0;
 for(let k=0;k<500;k++){
  const pt=[Math.cos(k*.1393)*199,Math.sin(k*.3773)*9,Math.sin(k*.55345)*18];
  const a=fract(k*.532),b=fract(k*.582);
  const A=phaseGradient(pt,a,b), B=gradient(p=>phaseValue(p,a,b),pt,.000005);
  for(let i=0;i<3;i++)worst=Math.max(worst,Math.abs(A[i]-B[i]));
 }
 assert.ok(worst<.00001,worst);
});
