import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {Raycaster,Mesh,Vector3,REVISION,ShaderLib} from 'three';
import {authorPartialWall} from '../src/partial-wall.ts';
import {finishSouris,OPENINGS,RECESS} from '../src/specimen.ts';
import {SHELL as S} from '../src/exact-shell.generated.ts';
import {EDGES,cap,toe,rel} from '../src/shell.ts';
const src=()=>({position:read('bank/q.position'),index:read('bank/q.index'),roof:read('bank/q.topFlag')});
const native=async()=>authorPartialWall(src());
const H=b=>createHash('sha256').update(new Uint8Array(b.buffer,b.byteOffset,b.byteLength)).digest('hex');
test('one exact selected original wall at /50 leaves roof and every existing peer intact',async()=>{
 assert.equal(REVISION,'187');
 const a=await native(),old=src(),E=new Uint16Array(Uint8Array.from(old.index).buffer);
 assert.deepEqual(a.report.retired,[3525,3531]);
 assert.deepEqual(a.complement.array,E.filter(n=>n<3525||n>=3531));
 assert.equal(a.complement.count,34197);
 assert.equal(a.report.onlySides.toString(),'4');
 for(let n=3537;n<3549;n++)assert(a.complement.array.includes(n));
 assert(!a.complement.array.includes(6957));assert.equal(H(old.index),S.signedNativeIndex);
 assert.equal(a.geometry.groups.length,0);
 assert(!a.geometry.index &&a.geometry.getAttribute('position').count===a.report.vertices);
 assert(a.report.parts.every(p=>p.side===4&&p.maxOut<=.087));
 a.geometry.dispose();a.material.dispose();
});
test('detached studio mode is identical by default; conservative wall export keeps original triangles and normals',async()=>{
 const a=await native(),w=finishSouris(false,[4]),spec=finishSouris(false);
 assert.equal(spec.mesh.geometry.getAttribute('position').count/3,1576);
 assert(spec.mesh.geometry.groups.some(x=>x.materialIndex===1));
 assert(spec.mesh.geometry.groups.some(x=>x.materialIndex===2));
 const g=a.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal');
 assert.equal(w.mesh.geometry.getAttribute('position').count,p.count);
 assert.equal(H(w.mesh.geometry.getAttribute('position').array),H(p.array));
 assert.equal(H(w.mesh.geometry.getAttribute('normal').array),H(n.array));
 const V=i=>new Vector3().fromBufferAttribute(p,i);
 for(let i=0;i<p.count;i+=3){
  const m=V(i+1).sub(V(i)).cross(V(i+2).sub(V(i)));
  assert(m.lengthSq()>1e-18);assert(m.normalize().dot(new Vector3().fromBufferAttribute(n,i))>.9998);
 }
 for(const q of [toe(4),cap(4),toe(5),cap(5)]){
  const f=new Vector3(...q.map(Math.fround));
  assert(Array.from({length:p.count},(_,i)=>V(i)).some(a=>a.equals(f)));
 }
 w.dispose();spec.dispose();a.geometry.dispose();a.material.dispose();
});
test('actual physical panes are behind original wall plane and solid, not transparent paint',async()=>{
 const a=await native(),e=EDGES[4],mesh=new Mesh(a.geometry,a.material);
 mesh.updateMatrixWorld(true);
 for(const o of OPENINGS.filter(x=>x.side===4)){
  const x=o.x-.13,y=(o.b+o.t)*.5-.09;
  const origin=new Vector3(...e.point(x,y,1.25)),dir=new Vector3(-e.out[0],0,-e.out[1]);
  const rays=new Raycaster(origin,dir,0,2.5).intersectObject(mesh,false);
  assert(rays.length>0);
  const depth=rel(e,rays[0].point.toArray())[2];
  assert(depth<=-.065&&depth>=-RECESS-1e-4,JSON.stringify({o,depth}));
 }
 assert(!a.material.transparent&&a.material.depthWrite&&a.material.depthTest);
 a.geometry.dispose();a.material.dispose();
});
test('mislabeled old geometry, changed exact signed peer or invalid selected sides reject',async()=>{
 for(const k of ['position','index','roof']){const f=src();f[k][0]^=1;await assert.rejects(authorPartialWall(f));}
 for(const i of [[],[4,4],[-1],[6],[1.8]])assert.throws(()=>finishSouris(false,i),/selected wall/);
 const a=await native(),source={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader};
 a.material.onBeforeCompile(source,null);
 assert(source.vertexShader.includes('attribute float sourisRoughness;')&&source.fragmentShader.includes('roughnessFactor=sourisMatRgh;'));
 assert.throws(()=>a.material.onBeforeCompile(source,null));
 a.geometry.dispose();a.material.dispose();
});
