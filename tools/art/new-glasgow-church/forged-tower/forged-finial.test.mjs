import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import * as T from 'three';
import {makeChurchDetached} from '../church-core.ts';import {makeChurchForged} from './forged-finial.ts';
const tags=['forged stem','independent paired scrolls','thistle foliage stem','forged leaf silhouettes','closed thistle leaf edges','thistle flower','thistle flower tip','thistle socket closure'];
test('only the named historic ornament is replaced: all held body words and local dimensions survive',()=>{
 const s=makeChurchDetached(),n=makeChurchForged();try{
  const flags=new Uint8Array(s.geometry.getAttribute('position').count);
  for(const k of tags)for(const [a,b] of s.runs[k])flags.fill(1,a,b);
  for(const key of ['position','normal','uv','churchRole']){
   const src=s.geometry.getAttribute(key),a=src.array,b=n.geometry.getAttribute(key).array,d=src.itemSize;let z=0;
   for(let i=0;i<flags.length;i++){if(flags[i])continue;for(let j=0;j<d;j++)assert(Object.is(a[i*d+j],b[z++]));}
   assert.equal(z,n.retained*d);assert.equal(b.length,(n.retained+n.added)*d);
  }
  assert.equal(n.retained,15072);assert.equal(n.removed,4056);assert.deepEqual(s.geometry.boundingBox,n.geometry.boundingBox);assert.equal(n.geometry.index,null);assert.equal(n.geometry.groups.length,0);assert.equal(n.material.transparent,false);assert(n.material.depthWrite&&n.material.side===T.FrontSide);assert.equal(s.material.vertexShader,n.material.vertexShader);assert(n.material.fragmentShader.includes('if(role>7.125&&role<7.375)'));assert.deepEqual(n.material.uniforms.churchSun.value.toArray(),s.material.uniforms.churchSun.value.toArray());
 }finally{s.dispose();n.dispose();}
});
// Independent verification of the FINAL Float32 words, not a test of any runtime-repair routine.
test('exactly one forward + one reverse traversal per uploaded edge; all individual shells outward',()=>{
 const q=makeChurchForged(),p=q.geometry.getAttribute('position'),ns=q.geometry.getAttribute('normal'),r=q.geometry.getAttribute('churchRole');
 try{
  const edges=new Map(),faces=new Set(),vertices=new Map(),tr=[],pts=[],parents=[],volumes=new Map();
  const find=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;};
  const join=(i,j)=>{const a=find(i),b=find(j);if(a!==b)parents[b]=a;};
  const id=v=>{const k=v.toArray().join(',');let i=vertices.get(k);if(i===undefined){i=pts.length;pts.push(v);parents.push(i);vertices.set(k,i);}return i;};
  const roles=[7.25,Math.fround(7.28),Math.fround(7.31)],counts=new Map();
  let lo=Infinity,hi=-Infinity,reach=0;
  for(let i=q.retained;i<p.count;i+=3){
   const a=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,i+j));
   const cross=a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0]));
   const role=r.getX(i);assert(roles.includes(role));counts.set(role,1+(counts.get(role)??0));
   assert(cross.length()>2e-8);const wn=cross.normalize();
   const ids=a.map(id);assert.equal(new Set(ids).size,3);const face=[...ids].sort((u,v)=>u-v).join(',');
   assert(!faces.has(face),'coincident faces');faces.add(face);join(ids[0],ids[1]);join(ids[1],ids[2]);tr.push(ids);
   for(let j=0;j<3;j++){
    assert.equal(r.getX(i+j),role);const normal=new T.Vector3().fromBufferAttribute(ns,i+j);assert(Math.abs(normal.length()-1)<1e-6);
    // Smooth blossom corners deliberately have a different normal from their plane, but never face backwards.
    assert(wn.dot(normal)>(role===roles[2]?.5:.99997));assert(a[j].toArray().every(Number.isFinite));
    lo=Math.min(lo,a[j].y);hi=Math.max(hi,a[j].y);reach=Math.max(reach,Math.abs(a[j].x+1.75));
    const u=ids[j],v=ids[(j+1)%3],edge=u<v?u+','+v:v+','+u, pair=edges.get(edge)??[0,0];pair[+(u<v)]++;edges.set(edge,pair);
   }
  }
  for(const [key,pair] of edges)assert.deepEqual(pair,[1,1],'unordered or open '+key);
  for(const ids of tr){const k=find(ids[0]);const f=volumes.get(k)??{origin:pts[ids[0]],v:0};
   const [a,b,c]=ids.map(i=>pts[i].clone().sub(f.origin));f.v+=a.dot(b.cross(c))/6;volumes.set(k,f);}
  assert.equal(volumes.size,25);for(const f of volumes.values())assert(f.v>1e-9,'inside-out shell');
  assert.equal(lo,Math.fround(11.205));assert.equal(hi,Math.fround(12.224));assert(reach>.25&&reach<.31);assert.equal(edges.size,18120);assert.equal(q.added/3,12080);assert.equal(counts.get(7.25),5088);
 }finally{q.dispose();}
});
test('all already-accepted shaft, socket, clasp and four scroll records stay byte-exact',()=>{
 const q=makeChurchForged();try{
 const hashes={position:'6bf9132324080ee33b659af3a965f2cc6885cd65deecdba516dac2401add003f',normal:'4bc8c25940782dbbeb4953d9785c1b6c1bd6c877aea8ba8cfd5fb568325cdba8',uv:'903a4b1249962573fe556562cc3008b39a9ea594385f85c22bd78e6bbac19c9d',churchRole:'ce919335ab9b1ab4b05daf783170e91f9a6729cdceceffc3e53e4ec6ed7b5b24'};
 for(const [name,expected] of Object.entries(hashes)){const b=q.geometry.getAttribute(name),a=b.array,w=b.itemSize;const part=Buffer.from(a.buffer,a.byteOffset+q.retained*w*4,5088*3*w*4);assert.equal(createHash('sha256').update(part).digest('hex'),expected);}
 }finally{q.dispose();}
});
test('all 25 separately closed forged solids physically connect to the socket',async()=>{
 const {connectedForging}=await import('./connected-stock.mjs');const f=makeChurchForged();try{assert.deepEqual(connectedForging(f.geometry,f.retained),{components:25,reached:25,isolated:[]});}finally{f.dispose();}
});
