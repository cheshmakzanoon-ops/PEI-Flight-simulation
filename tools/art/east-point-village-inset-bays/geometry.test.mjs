import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {sealedOriginal,makeStudy,createStudio,chartPoint,clearOutline,SIZE} from './east-bays.ts';
const raw=read(new URL('./ORIGINAL.json',import.meta.url)), lock=JSON.parse(read(new URL('./PRELOCK.json',import.meta.url)));
const o=await sealedOriginal(raw), {geometry,unchanged,authored:a,face:f}=makeStudy(o);
const sha=x=>createHash('sha256').update(Buffer.from(x.buffer,x.byteOffset,x.byteLength)).digest('hex');
const at=(p,i)=>Array.from(p.slice(i*3,i*3+3));
const key=x=>Array.from(x, x=>Object.is(x,-0)?0:x).join(',');
const cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const vec=p=>new T.Vector3(...p);
test('only sealed schema & bytes, no caller clones or typed changes',async()=>{
 const bad=Uint8Array.from(raw);bad[650]^=2;
 await assert.rejects(sealedOriginal(bad),/source digest mismatch/);
 assert.throws(()=>makeStudy(structuredClone(o)),/exact sealed/);
 assert.throws(()=>o.payload.position[3]=-8,TypeError);
 assert.throws(()=>o.span[0]=0,TypeError);
 for(const k of Object.keys(SIZE)) {
  const A=k==='facadeStyle'?Uint8Array:Float32Array;
  assert.equal(sha(A.from(o.payload[k])),o.lanes[k].feature);
  assert.equal(sha(A.from(o.payload[k].slice(12*SIZE[k]))),o.lanes[k].protected);
 }
});
test('only four old wall triangles replaced; all other 10 retained with complete six lanes and native-exact world sums',()=>{
 assert.deepEqual(o.span,[10770,10812]);assert.equal(geometry.attributes.position.count,42);
 assert.equal(unchanged.attributes.position.count,30);
 for(const [k,n] of Object.entries(SIZE))for(let j=0;j<30*n;j++){
 const a=unchanged.attributes[k].array[j], b=k==='position'?a+o.local[j%3]:a;
 assert.ok(Object.is(b,o.payload[k][12*n+j]),`${k} ${j}`);
 }
 assert.deepEqual(Array.from(unchanged.attributes.topFlag.array),Array.from({length:30},(_,j)=>+(j>=12&&j<24)));
 assert.deepEqual(f[0].b,f[1].a);
 assert.equal(geometry.index,null);
});
test('original walls have one complete exact toe/eave/corner seam on each hard boundary and no internal cracks or duplicate sheets',()=>{
 const tris=a.position.length/9;
 assert(tris>=170&&tris<=230); assert.equal(a.uv.length,tris*6); assert.equal(a.role.length,tris*3);
 for(const g of f){
 const enclosing=clearOutline(g).map(p=>key(chartPoint(g,...p,0).map(Math.fround)));
 const wanted=new Set(enclosing.map((k,i)=>[k,enclosing[(i+1)%4]].sort().join('|')));
 const edges=new Map(), vertices=new Set();
 let T=0;
 for(const row of a.parts.filter(p=>p.face===g.id)){
  for(let j=row.start;j<row.end;j+=3){
   const p=[0,1,2].map(k=>at(a.position,j+k)), ids=p.map(key);
   p.forEach(x=>vertices.add(key(x))); T++;
   const n=vec(p[1]).sub(vec(p[0])).cross(vec(p[2]).sub(vec(p[0])));assert(n.lengthSq()>1e-12);
   assert(n.normalize().dot(vec(at(a.normal,j)))>.99999);
   for(let s=0;s<3;s++){const x=ids[s],y=ids[(s+1)%3],v=[x,y].sort().join('|'),v0=edges.get(v)??[];
    v0.push(x<y?1:-1);edges.set(v,v0);}
  }
 }
 assert.equal(vertices.size-edges.size+T,1);
 assert.deepEqual(new Set([...edges].filter(([,v])=>v.length===1).map(([k])=>k)),wanted);
 for(const [k,v] of edges) if(!wanted.has(k))assert.deepEqual(v.sort(),[-1,1],k);
 }
});
test('all new Float32 surfaces stay inside the same plan and between old toe and intact eave',()=>{
 const hull=[f[0].a,f[0].b,f[1].b,at(geometry.attributes.position.array,14)].map(x=>[x[0],x[2]]);
 function signedClear(p,k){const a=hull[k],b=hull[(k+1)%hull.length];return cross2(a,b,p)/Math.hypot(b[0]-a[0],b[1]-a[1]);}
 for(const row of a.parts)for(let i=row.start;i<row.end;i++){
  const F=f[row.face],p=at(a.position,i),u=(p[0]-F.a[0])*F.u[0]+(p[2]-F.a[2])*F.u[2], d=-(p[0]-F.a[0])*F.n[0]-(p[2]-F.a[2])*F.n[2], toe=F.a[1]+(F.b[1]-F.a[1])*u/F.w;
  assert(p[1]>=toe-2e-6&&p[1]<=F.top+2e-6);
  assert(d>=-2e-6&&d<=.760002);
  for(let k=0;k<4;k++)assert(signedClear([p[0],p[2]],k)>=-2e-6);
 }
});
test('real Three.js rays hit old rim zero and physically backed recessed panels, no imaginary holes',()=>{
 const old=createStudio(o,false), next=createStudio(o,true), [m0]=old.root.children;
 const m1=next.root.children[1];
 function cast(m,g,u,y){const pt=vec(chartPoint(g,u,y,0)),n=vec(g.n);
  return new T.Raycaster(pt.addScaledVector(n,2),n.negate(),0,4).intersectObject(m);}
 for(const g of f){
  assert(Math.abs(cast(m1,g,g.w*.35,g.top-.23)[0].distance-2)<2e-6);
  for(const bay of g.openings){
   const b=bay.outer,u=b[0]+.30*(b[1]-b[0]),h=b[2]+.73*(b[3]-b[2]);
   assert(Math.abs(cast(m0,g,u,h)[0].distance-2)<2e-6);
   assert(Math.abs(cast(m1,g,u,h)[0].distance-2-bay.depth)<2e-6);
   for(let i=0;i<11;i++)for(let j=0;j<9;j++){
    const ray=cast(m1,g,b[0]+(i+.41)/11*(b[1]-b[0]),b[2]+(j+.33)/9*(b[3]-b[2]));
    assert(ray.length>0&&ray[0].distance>=2-2e-6&&ray[0].distance<=2+bay.depth+2e-6);
   }
  }
 }
 assert.equal(m1.material.transparent,false);assert.equal(m1.material.side,T.FrontSide);assert.equal(m1.material.opacity,1);
 assert.equal(m1.material.depthWrite,true);assert.equal(m1.material.depthTest,true);
 old.dispose();next.dispose();
});
