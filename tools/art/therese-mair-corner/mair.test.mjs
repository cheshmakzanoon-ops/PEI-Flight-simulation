import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {illustratedOpenings,makeMairExterior,createMairMaterial,shingleSource,MAIR_PROVENANCE,LOCAL_DESIGN,ROLES} from './mair.ts';
const scope=fn=>{const {group,dispose}=makeMairExterior();try{group.updateMatrixWorld(true);return fn(group);}finally{dispose();}};
const v=(g,i)=>new T.Vector3().fromBufferAttribute(g.getAttribute('position'),i);
const role=(g,what)=>g.children.find(x=>x.userData.role===what);
const h=data=>createHash('sha256').update(data).digest('hex');
const tri=g=>g.getAttribute('position').count/3;
function assertClosed(root,match,roles){
 const edges=new Map(), count=[];
 for(const r of roles){
  const o=role(root,r),buf=o.geometry;
  for(const [feature,ranges]of Object.entries(o.userData.ranges)){
   if(!match(feature))continue;
   count.push(feature);
   for(const [a,b]of ranges)for(let i=a;i<b;i+=3)for(let j=0;j<3;j++){
    const u=v(buf,i+j).toArray().join(','),z=v(buf,i+(j+1)%3).toArray().join(',');
    assert.notEqual(u,z);const k=[u,z].sort().join(';');
    const a=edges.get(k)??[];a.push(u<z?1:-1);edges.set(k,a);
   }
  }
 }
 assert(count.length>0);
 assert([...edges.values()].every(a=>a.length===2&&a[0]+a[1]===0),'exact F32 shell edge pairing');
 return count.length;
}

test('unmounted unitless distinct object; no geo, photograph, dependency or scene side effect',()=>scope(g=>{
 assert.equal(g.parent,null);assert.deepEqual(g.position.toArray(),[0,0,0]);assert.deepEqual(g.scale.toArray(),[1,1,1]);
 assert.equal(LOCAL_DESIGN.geoTransform,null);assert.equal(LOCAL_DESIGN.oldTileBinding,null);
 assert.equal(g.userData.installAuthority,false);assert.equal(g.userData.measurement,false);assert.equal(g.userData.referencePixels,0);
 assert.deepEqual(g.children.map(x=>x.userData.role),ROLES);assert.equal(g.children.reduce((a,b)=>a+tri(b.geometry),0),5190);
 assert(g.children.every(m=>m.material.isMeshStandardMaterial&&!m.material.map&&!m.material.normalMap&&!m.material.alphaMap&&!m.material.transparent));
 const b=new T.Box3().setFromObject(g);
 assert.equal(b.min.y,0);assert(b.max.y>LOCAL_DESIGN.ridge&&b.max.y<9.32);
}));
test('typed P/N/UV finite; positive winding, distinct triangles, all role IDs scoped',()=>scope(g=>{
 const keys=new Set();
 for(const m of g.children){
  const b=m.geometry,P=b.getAttribute('position'),N=b.getAttribute('normal'),U=b.getAttribute('uv');
  assert.equal(b.index,null);assert.equal(P.count,N.count);assert.equal(P.count,U.count);
  assert([P,N,U].every(o=>o.array instanceof Float32Array&&o.array.every(Number.isFinite)));
  let ranges=0;
  for(const rs of Object.values(m.userData.ranges))for(const [a,z]of rs){assert(a>=0&&a<z&&z<=P.count&&a%3===0&&z%3===0);ranges+=z-a;}
  assert.equal(ranges,P.count);
  for(let i=0;i<P.count;i+=3){
   const a=v(b,i),z=v(b,i+1),c=v(b,i+2),n=z.clone().sub(a).cross(c.clone().sub(a));
   assert(n.lengthSq()>1e-12);assert(n.normalize().dot(new T.Vector3().fromBufferAttribute(N,i))>.999);
   const k=[a,z,c].map(p=>p.toArray().join(',')).sort().join(';');
   assert(!keys.has(k),'coplanar exactly coincident whole triangle');keys.add(k);
  }
 }
}));
test('geometric eave wraps and finished pitch are closed at actual F32 edge joins',()=>scope(g=>{
 assert.equal(assertClosed(g,x=>x.startsWith('shop-wrap-miter/'),['cornice']),2);
 assert.equal(assertClosed(g,x=>/^(pitched-georgian|raking-fascia|closed-back-of-pitched|closed-eave-thickness)/.test(x),['roof','cornice']),10);
 const b=Object.keys(role(g,'woodBrackets').userData.ranges);
 assert.equal(b.length,52);
 assert(b.filter(x=>x.startsWith('commercial-pair')).length===14);
 assert(b.filter(x=>x.startsWith('paired-eaves')).length===28);
 assert(b.filter(x=>x.startsWith('dwelling-canopy-bearing')).length===2);
 assert.equal(assertClosed(g,x=>x===b[0],['woodBrackets']),1);
}));
test('ground separation, bay and multiple real sash leaf panes, no historic verandah guessed',()=>scope(g=>{
 const list=illustratedOpenings(),panes=role(g,'glazedPanes');
 assert.equal(list.filter(x=>x.panes?.toString()==='2,1'&&x.role==='upper').length,7);
 assert(list.some(x=>x.wall==='return'&&x.role==='commercial'));
 assert(list.some(x=>x.kind==='bay')&&list.some(x=>x.kind==='homeDoor'));
 for(const x of list.filter(x=>x.kind==='window')){
  for(const q of ['upper','lower']){
   const sub=Object.keys(panes.userData.ranges).filter(r=>r.startsWith(x.id+'/'+q+'/pane'));
   assert.equal(sub.length,x.panes[0]*x.panes[1],x.id);
  }
 }
 assert(Object.keys(panes.userData.ranges).includes('shop-transom-door/transom'));
 assert(!g.children.some(x=>Object.keys(x.userData.ranges).some(a=>a.includes('verandah'))));
 // Every actual glass triangle centroid is visible through a real recess from exterior,
 // not drawn over a solid generic building panel.
 const buf=panes.geometry,N=buf.getAttribute('normal');let count=0;
 for(let i=0;i<N.count;i+=3){
  const p=v(buf,i).add(v(buf,i+1)).add(v(buf,i+2)).divideScalar(3),n=new T.Vector3().fromBufferAttribute(N,i);
  const ray=new T.Raycaster(p.clone().addScaledVector(n,2),n.clone().negate(),0,6),hit=ray.intersectObjects(g.children)[0];
  assert(hit?.object===panes&&hit.point.distanceTo(p)<2e-5);
  count++;
 }
 assert.equal(count,118);
}));
test('only shingle finish changes at zero; stock tone/output and derivative filter retained',()=>{
 const a=makeMairExterior(),b=makeMairExterior({refined:false});
 try{
  for(const [i,r]of ROLES.entries())for(const name of ['position','normal','uv'])
   assert.deepEqual(a.group.children[i].geometry.attributes[name].array,b.group.children[i].geometry.attributes[name].array,r);
  const {vertexShader:v,fragmentShader:f}=T.ShaderLib.standard,p=shingleSource(v,f);
  assert(p&&p.vertexShader.includes('mairStudyUV=uv;')&&p.fragmentShader.includes('fwidth(grid)'));
  assert(p.fragmentShader.includes('#include <colorspace_fragment>'));
  assert.equal(shingleSource(p.vertexShader,p.fragmentShader),undefined);
  assert.equal(shingleSource(v,f+'\n#include <color_fragment>'),undefined);
  const mat=createMairMaterial('shingleField');mat.dispose();
 }finally{a.dispose();b.dispose();}
});
test('GLB binary reopens in real Three loader; exact finite untextured scene without extra resources',async()=>{
 const p=readFileSync(new URL('./mair-exterior.glb',import.meta.url)),a=JSON.parse(readFileSync(new URL('./ASSET.json',import.meta.url)));
 assert.equal(h(p),a.sha256);
 assert.equal(p.toString('utf8',0,4),'glTF');assert.equal(p.readUInt32LE(4),2);assert.equal(p.readUInt32LE(8),p.length);
 const j=JSON.parse(p.toString('utf8',20,20+p.readUInt32LE(12)));
 assert(j.buffers.length===1&&!j.buffers[0].uri&&!j.images&&!j.textures);
 const binary=Uint8Array.from(p).buffer;
 const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(binary,'',resolve,reject));
 const q=gltf.scene.children[0];assert(q.userData.installAuthority===false);
 const meshes=[];q.traverse(o=>{if(o.isMesh)meshes.push(o);});
 assert.deepEqual(meshes.map(o=>o.userData.role),ROLES);assert.equal(meshes.reduce((a,b)=>a+tri(b.geometry),0),5190);
});
