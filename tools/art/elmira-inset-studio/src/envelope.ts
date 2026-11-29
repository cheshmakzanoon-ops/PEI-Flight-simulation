/** Authenticated original fixed roof shape and one purely authored inner body plan. */
import * as T from 'three';
import data from '../vendor/roof/fit.json' with {type:'json'};
import {makeElmiraRoof,type RoofInputs} from '../vendor/roof/roof.ts';
import {applyElmiraShingleFinish} from '../vendor/roof/shingle-finish.ts';
import {ELMIRA_PACKET as P} from '../vendor/runtime/elmira.generated.ts';

export type XY=[number,number];
export type V=[number,number,number];
export type Inset=0.9|1.5;
export type Tri=readonly [V,V,V];
export const fit=data as unknown as RoofInputs;
export const origin=P.origin;
export const dot=(p:XY,q:XY)=>p[0]*q[0]+p[1]*q[1];
export const det=(p:XY,q:XY)=>p[0]*q[1]-p[1]*q[0];
export const sum=(p:XY,q:XY):XY=>[p[0]+q[0],p[1]+q[1]];
export const sub=(p:XY,q:XY):XY=>[p[0]-q[0],p[1]-q[1]];
export const scale=(p:XY,a:number):XY=>[p[0]*a,p[1]*a];
export const horiz=(x:V):XY=>[x[0],x[2]];
export const f=(u:number,v:number):XY=>sum(scale(fit.world.worldXZPerU,u),scale(fit.world.worldXZPerV,v));
export function point(u:number,y:number,v:number){
 const x=f(u,v);return new T.Vector3(origin[0]+x[0],origin[1]+y,origin[2]+x[1]);
}
export const buffer=(s:string)=>Uint8Array.from(atob(s),v=>v.charCodeAt(0));
const dd=new Float32Array(buffer(P.upper.position).buffer);
export const measured:Tri[]=Array.from({length:36},(_,i)=>[0,1,2].map(j=>[...dd.slice(9*i+3*j,9*i+3*j+3)]as V)as [V,V,V]);
const slab=measured.flat();
const ep=fit.ringUV.map(q=>{
 const x=f(...q);
 const match=slab.slice().sort((a,b)=>Math.hypot(...sub(horiz(a),x))-Math.hypot(...sub(horiz(b),x)))[0];
 if(Math.hypot(...sub(horiz(match),x))>2e-6)throw Error('Recorded original corner not supported');
 return match;
});
export const eave=ep.map(horiz);
const m=eave.reduce((p,q)=>sum(p,scale(q,.25)),[0,0]as XY);
export const outside=(a:XY,b:XY)=>{
 const e=sub(b,a),unit=scale(e,1/Math.hypot(...e));let n:XY=[unit[1],-unit[0]];
 if(dot(n,sub(a,m))<0)n=scale(n,-1);
 return n;
};
export const normals=eave.map((a,i)=>outside(a,eave[(i+1)%4]));
const intercepts=eave.map((a,i)=>dot(a,normals[i]));
const replace=(a:XY,x:number,b:XY,y:number):XY=>{
 const c=det(a,b);if(Math.abs(c)<.2)throw Error('Unstable inner wall');
 return [(b[1]*x-a[1]*y)/c,(a[0]*y-b[0]*x)/c];
};
export function inner(inset:Inset){
 if(inset!==.9&&inset!==1.5)throw Error('Unregistered studio variation');
 return eave.map((_,i)=>{const j=(i+3)%4;return replace(normals[i],intercepts[i]-inset,normals[j],intercepts[j]-inset);});
}
export function canopyY(tr:Tri,p:XY,guard=0){
 const [a,b,c]=tr.map(horiz),d=sub(p,a),v=sub(b,a),u=sub(c,a),D=det(v,u);
 if(Math.abs(D)<1e-14)throw Error('Flat XY face');
 const x=det(d,u)/D,y=det(v,d)/D;
 if(guard>=0&&(x< -guard||y< -guard||x+y>1+guard))return undefined;
 return tr[0][1]+x*(tr[1][1]-tr[0][1])+y*(tr[2][1]-tr[0][1]);
}
export function roofAt(p:XY){
 const vv=measured.map(t=>canopyY(t,p,4e-7)).filter((item):item is number=>item!==undefined);
 if(!vv.length)throw Error('Geometry outside the exact original roof support');
 return Math.max(...vv);
}
export function stations(a:XY,b:XY):number[]{
 const d=sub(b,a),r=[0,1];
 for(const t of measured){
  const xy=t.map(horiz);
  for(let j=0;j<3;j++){
   const u=xy[j],v=sub(xy[(j+1)%3],u),xb=sub(u,a),den=det(d,v);
   if(Math.abs(den)<1e-13)continue;
   const i=det(xb,v)/den,k=det(xb,d)/den;
   if(i>1e-8&&i<1-1e-8&&k>=-1e-8&&k<=1+1e-8)r.push(i);
  }
 }
 return r.sort((i,j)=>i-j).filter((x,i,a)=>i===0||x-a[i-1]>1e-8);
}
export const exactRoofPositionBytes=(g:T.Group)=>{
 const r=new Uint8Array(108*3*4);let i=0;
 for(const g0 of g.children){
  if(!(g0 instanceof T.Mesh)||!g0.name.includes('/'))continue;
  if(g0.name.startsWith('studio/'))continue;
  const p=g0.geometry.getAttribute('position') as T.BufferAttribute;
  const a=new Uint8Array(p.array.buffer,p.array.byteOffset,p.array.byteLength);
  r.set(a,i);i+=a.length;
 }
 if(i!==r.length)throw Error('Original ordered roof draw spans changed');return r;
};
let prototypeRoof:T.Group|undefined;
export function roofGroup(){
 if(!prototypeRoof){
  prototypeRoof=makeElmiraRoof(fit);
  if(!prototypeRoof.position.toArray().every((x,i)=>x===origin[i]))throw Error('Measured pose changed');
  const b=exactRoofPositionBytes(prototypeRoof),s=buffer(P.upper.position).subarray(0,b.length);if(!b.every((x,i)=>x===s[i]))throw Error('Measured roof position bytes changed');
  applyElmiraShingleFinish(prototypeRoof,fit);
  prototypeRoof.name='36 measured faces / fixed original pose';
  const v=new T.Float32BufferAttribute(dd.subarray(324),3),g=new T.BufferGeometry();
  g.setAttribute('position',v);g.computeVertexNormals();g.computeBoundingSphere();
  const closure=new T.Mesh(g,new T.MeshStandardMaterial({color:0x535a53,roughness:.91,side:T.DoubleSide}));
  closure.name='studio/existing six historic-geometry seam closures (not measured)';closure.castShadow=true;closure.receiveShadow=true;
  prototypeRoof.add(closure);
 }
 return prototypeRoof.clone(true);
}
