import {test,after} from 'node:test';
import A from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {makeWoodlandStudy, type StudySource} from '../src/model.ts';
import {interiorRange,oldSurface} from '../src/ground.ts';

const bytes=readFileSync(new URL('../source.json',import.meta.url)),source=JSON.parse(bytes.toString()) as StudySource;
const M=makeWoodlandStudy(source);after(()=>M.dispose());
const H=(a:Uint8Array)=>createHash('sha256').update(a).digest('hex');
test('three exact original captured source roles only, complete fixed stems and archived lenses',()=>{
 A.equal(H(bytes),'53025bae2a822f26e4fa5c6bc45d7232943eba1bc324adfd90b94c91ff3c6a2c');
 const roots=source.roots.filter(a=>a.eligible),hist=[0,0,0,0];
 for(const p of roots)hist[p.row[5]]++;
 A.deepEqual(hist,[61,63,45,22]);
 A.equal(new Set(source.roots.map(q=>q.key)).size,1247);
 for(const c of source.cameras){
  const {camera}=M.select(c.id,'reference');
  A.deepEqual(camera.projectionMatrix.elements,c.p);
  const mapped=new T.Matrix4().fromArray(c.v).multiply(new T.Matrix4().makeTranslation(...source.origin));
  A.deepEqual(camera.matrixWorldInverse.elements,mapped.elements);
  A.ok(camera.position.clone().add(new T.Vector3(...source.origin)).distanceTo(new T.Vector3(...c.eye))<2e-9);
 }
 A.throws(()=>M.select('700','reference'));
});
test('same closed root dimensional envelope and exact old facet intersection from real entry',()=>{
 const p=M.art.geometry.getAttribute('position'),roof=oldSurface(source);
 for(const s of M.art.spans){
  const q=s.root;if(!q.eligible)continue;
  const [x,y,z,h,w]=q.row,[a,b,c]=source.origin;
  A.ok(Math.abs((s.vertical[0]+b)-y)<.00002);
  A.ok((s.vertical[1]+b)-y<=h+.00002);
  for(let i=s.from;i<s.to;i++)A.ok(Math.hypot(p.getX(i)+a-x,p.getZ(i)+c-z)<=w/2+.00003);
  const ground=roof.at(x-a,z-c);A.ok(ground);
  A.ok(Math.abs(ground.y+b-q.grade)<.0000001);
  A.ok(ground.y+b>y && ground.y+b<y+h*.20);
 }
 A.deepEqual(M.ground.geometry.getAttribute('position').array,new Float32Array(source.terrain.position));
});
test('all unenrolled tree lanes have byte-identical typed geometry and material words, never receiver or cast regrading',()=>{
 for(let t=0;t<source.roots.length;t++){
  const a=M.old.spans[t],b=M.art.spans[t];A.equal(a.key,b.key);
  if(a.root.eligible)continue;
  for(const n of ['position','normal','paint','foliage','owner']){
   const g=M.old.geometry.getAttribute(n),j=M.art.geometry.getAttribute(n);
   A.deepEqual(g.array.slice(a.from*g.itemSize,a.to*g.itemSize),j.array.slice(b.from*j.itemSize,b.to*j.itemSize));
  }
  const x=M.old.geometry.getIndex()!,y=M.art.geometry.getIndex()!;
  A.deepEqual(Array.from(x.array.slice(a.indexFrom,a.indexTo),k=>k-a.from),Array.from(y.array.slice(b.indexFrom,b.indexTo),k=>k-b.from));
 }
});
test('original actual sun transform uses one solar sample chart in two arms; finish linear support never crosses signed whole receiving footprint',()=>{
 const g=M.ground,b=g.old,c=g.finish;
 A.deepEqual(g.stats.shadowSize[0],g.stats.shadowSize[1]);
 const bb=b.box;let changed=0;
 for(let i=0;i<b.width*b.height;i++){
  const p=4*i;A.equal(b.rgba[p+3],255);A.equal(c.rgba[p+3],255);
  if(b.rgba[p]===c.rgba[p]&&b.rgba[p+1]===c.rgba[p+1]&&b.rgba[p+2]===c.rgba[p+2])continue;
  changed++;
  const x=bb[0]+i%b.width+.5+source.origin[0],z=bb[1]+Math.floor(i/b.width)+.5+source.origin[2];
  A.ok(interiorRange(source,x,z)>2);
  for(const j of [-1,1])for(const k of [-1,1])A.ok(interiorRange(source,x+j,z+k)>0);
 }
 A.equal(changed,g.stats.changed);A.ok(changed>20000);A.ok(g.stats.shadowDelta>5000);
});
test('two drawable meshes in every look, exact receiver re-use and idempotent reference restore',()=>{
 const scene=M.select('300','reference').scene;
 const actors=scene.children as T.Mesh[];
 const original=actors[0].material;
 A.deepEqual(actors.map(o=>o.visible),[true,true,false]);
 M.select('300','crown');
 A.deepEqual(actors.map(o=>o.visible),[true,false,true]);A.equal(actors[0].material,original);
 M.select('300','finish');
 A.deepEqual(actors.map(o=>o.visible),[true,false,true]);A.notEqual(actors[0].material,original);
 const selected=M.select('300','reference');
 A.equal(selected.scene,scene);A.equal(actors[0].material,original);A.deepEqual(actors.map(o=>o.visible),[true,true,false]);
 for(const o of actors)A.ok(!(o.material as T.Material).transparent);
});
