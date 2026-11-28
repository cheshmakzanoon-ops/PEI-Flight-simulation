import * as T from 'three';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {bankRoles,makeBankFixtureGeometry,bankFixtureFace} from './bank-geometry.ts';
import {bankFragment,makeWoodBankStudy} from './bank-material.ts';
const sha=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');

function custody(g){
 return [g.index.array,...Object.values(g.attributes).map(a=>a.array)].map(sha);
}
test('bank/sea/turf rig deterministic, typed indexed opaque geometry budget',()=>{
 const a=makeBankFixtureGeometry(),b=makeBankFixtureGeometry();
 assert.equal(T.REVISION,'187');
 assert.deepEqual(custody(a),custody(b));
 assert.equal(a.index.count/3,63638);
 assert.equal(a.attributes.position.count,34455);
 assert.equal(a.attributes.position.itemSize,3);
 assert.equal(a.attributes.normal.itemSize,3);
 assert.equal(a.attributes.bankLocal.itemSize,2);
 assert.equal(a.attributes.bankRole.itemSize,1);
 assert(a.index.array instanceof Uint16Array);
 assert(a.attributes.position.array instanceof Float32Array);
 assert(a.attributes.bankRole.array instanceof Uint8Array);
 assert.equal((a.index.array.byteLength+Object.values(a.attributes).reduce((n,x)=>n+x.array.byteLength,0)),1518843);
 assert.equal(a.groups.length,0);
 a.dispose();b.dispose();
});
test('all packed triangles finite, within owner and outward by role, and all non-border edges oppose',()=>{
 const g=makeBankFixtureGeometry(), P=g.attributes.position.array,N=g.attributes.normal.array,R=g.attributes.bankRole.array,I=g.index.array;
 const edges=new Map();
 for(let i=0;i<P.length;i++)assert(Number.isFinite(P[i])&&Number.isFinite(N[i]));
 for(let i=0;i<R.length;i++)assert(Math.abs(Math.hypot(N[3*i],N[3*i+1],N[3*i+2])-1)<.000001);
 const seen=new Set();
 for(let k=0;k<I.length;k+=3){
  const [a,b,c]=I.slice(k,k+3);
  assert(a!==b&&b!==c&&c!==a);
  assert(R[a]===R[b]&&R[b]===R[c]);
  const f0=[P[3*b]-P[3*a],P[3*b+1]-P[3*a+1],P[3*b+2]-P[3*a+2]];
  const f1=[P[3*c]-P[3*a],P[3*c+1]-P[3*a+1],P[3*c+2]-P[3*a+2]];
  const v=[f0[1]*f1[2]-f0[2]*f1[1],f0[2]*f1[0]-f0[0]*f1[2],f0[0]*f1[1]-f0[1]*f1[0]];
  assert(Math.hypot(...v)>1e-5);
  if(R[a]===bankRoles.bank)assert(v[2]>0);
  else if(R[a]!==bankRoles.sky)assert(v[1]>0);
  else assert(v.every(Number.isFinite)&&v[0]*P[3*a]+v[1]*P[3*a+1]+v[2]*P[3*a+2]<0);
  for(const [j,l] of [[a,b],[b,c],[c,a]]){
   const code=Math.min(j,l)*65536+Math.max(j,l);
   const side=j<l?1:-1;
   const [n,s]=edges.get(code)??[0,0];
   edges.set(code,[n+1,s+side]);
  }
  seen.add(R[a]);
 }
 const border=[0,0,0,0,0];
 for(const [code,[n,s]] of edges){
  assert(n===1||(n===2&&s===0));
  if(n===1)border[R[Math.floor(code/65536)]]++;
 }
 assert.deepEqual(border,[0,4,1742,1760,1754]);
 assert.equal(seen.size,5);g.dispose();
});
test('every packed toe/crest point is an identical seam with the right visual-only roles',()=>{
 const g=makeBankFixtureGeometry(),p=g.attributes.position.array,q=g.attributes.bankLocal.array;
 const n=865;
 for(let i=0;i<n;i++){
  const b0=i,b1=16*n+i,f0=17*n+i,f1=25*n+i;
  assert.deepEqual(p.slice(b0*3,b0*3+3),p.slice(f0*3,f0*3+3));
  assert.deepEqual(p.slice(b1*3,b1*3+3),p.slice(f1*3,f1*3+3));
  assert.equal(q[2*b0],0);
  assert.equal(q[2*b1+1],0);
  assert.equal(g.attributes.bankRole.array[b0],bankRoles.bank);
  assert.equal(g.attributes.bankRole.array[f0],bankRoles.beach);
  assert.equal(g.attributes.bankRole.array[f1],bankRoles.turf);
  assert(p[b0*3+1]>.07 && p[b1*3+1]<4.9);
  assert.equal(p[b0*3+1],Math.fround(bankFixtureFace((i/864-.5)*490,0)[1]));
 }
 g.dispose();
});
test('gain starts neutral, borrows one owner, rejects invalid gain and only changes one scalar',()=>{
 const sun=new T.Vector3(-.61,.71,.27),a=makeWoodBankStudy(sun),m=a.material;
 assert.equal(a.mesh.geometry,a.geometry);assert.equal(a.mesh.material,m);
 assert.equal(m.uniforms.bankGain.value,0);
 assert.notEqual(m.uniforms.bankSun.value,sun);
 assert.equal(m.uniforms.bankProof.value,0);
 assert(Math.abs(m.uniforms.bankSun.value.length()-1)<1e-13);
 const before=custody(a.geometry),geo=a.geometry,prev=a.material;
 for(const v of [-Infinity,1.001,NaN,.8,-.006,2])assert.throws(()=>a.setGain(v));
 assert.throws(()=>makeWoodBankStudy(new T.Vector3()));
 a.setGain(1); assert.equal(m.uniforms.bankGain.value,1);
 a.setGain(0); assert.equal(m.uniforms.bankGain.value,0);
 assert.deepEqual(custody(a.geometry),before);
 assert.equal(a.geometry,geo);assert.equal(a.material,prev);
 assert(m.depthWrite&&m.depthTest&&!m.transparent);
 assert(!/\b(?:discard|gl_FragDepth|texture\w*|sampler\w*)\s*\(/.test(bankFragment));
 assert(!/\b(?:discard|gl_FragDepth)\b/.test(bankFragment));
 assert.equal(bankFragment.match(/jqBank\(/g).length,2);
 a.dispose();
});
