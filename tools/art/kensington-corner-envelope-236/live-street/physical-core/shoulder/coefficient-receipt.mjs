import {readFileSync as read}from'node:fs';import assert from'node:assert/strict';
import{BufferGeometry,BufferAttribute,Matrix4}from'three';
import{prepareShoulderReceiver,SHOULDER_RENDER_CONTRACT as K}from'./receiver.ts';
const source=process.env.EXACT_STREET_LANES,raw=read('FIT.json','utf8'),fit=JSON.parse(raw),g=new BufferGeometry();
for(const [k,t,n]of [['position',Float32Array,3],['uv',Float32Array,2],['index',Uint16Array,1]]){
 const a=new BufferAttribute(new t(Uint8Array.from(read(source+'/ground-'+k+'.bin')).buffer),n,false);
 if(k==='index')g.setIndex(a);else g.setAttribute(k,a);
}
const s=await prepareShoulderReceiver(g,new Matrix4().fromArray(K.model),raw);assert(s);
const at=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)],val=(p,f)=>p[0]*f[0]+p[2]*f[1]+f[2],
 xy=p=>[p[0],p[2]],cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function f([a,b,c]){
 const x=b[0]-a[0],z=b[2]-a[2],X=c[0]-a[0],Z=c[2]-a[2],n=x*Z-z*X;
 if(Math.abs(n)<1e-12)return null;
 const u=((b[1]-a[1])*Z-(c[1]-a[1])*z)/n,v=(x*(c[1]-a[1])-X*(b[1]-a[1]))/n;
 return [u,v,a[1]-a[0]*u-a[2]*v];
}
const old=Object.entries(fit.ground).map(([key,q])=>{
 const pos=q.oldIndex.map(i=>at(g.attributes.position,i));
 return {face:Number(key),index:q.oldIndex,coefficients:f(pos),pos};
});
function parent(t){
 const a=old.filter(o=>t.every(v=>{
  const [A,B,C]=o.pos.map(xy),p=xy(v),d=cross(A,B,C);
  return Math.min(cross(p,B,C)/d,cross(A,p,C)/d,cross(A,B,p)/d)>=-5e-6;
 }));
 assert(a.length>0);return a[0];
}
function arcs(a) {
 const rows=[],maxs=[],work=a.attributes.position,o=K.count;
 for(let i=o;i<work.count;i+=3){
  const p=[0,1,2].map(k=>at(work,i+k)),h=parent(p),c=f(p);
  const lift=p.map(x=>x[1]-val(x,h.coefficients)),max=Math.max(...lift),min=Math.min(...lift);
  assert(min>=-1e-5&&max<=.03702);
  const extra=c?Math.hypot(c[0]-h.coefficients[0],c[1]-h.coefficients[1]):null;
  if(extra!==null)maxs.push(extra);
  rows.push({firstVertex:i,facet:h.face,coefficients:c,vertical:c===null,originalLiftMinMaxM:[min,max],nativeModeledSlopeDifference:extra});
 }
 return {rows,maxLift:Math.max(...rows.map(t=>t.originalLiftMinMaxM[1])),maxSlopeDelta:Math.max(...maxs)};
}
const n=arcs(s.neutral),b=arcs(s.seated);
assert(n.maxLift<1e-5&&n.rows.length===98&&!n.rows.some(q=>q.vertical)&&b.rows.filter(q=>q.vertical).length===24);
console.log(JSON.stringify({scope:'Old/neutral/seated actual uploaded-shape typed coefficients in one original native ground model basis; only CPU, no submission/optical/collision claim.',
 renderContract:K,authenticator:s.proof,old,neutral:n,seated:b},null,2));
s.dispose();
