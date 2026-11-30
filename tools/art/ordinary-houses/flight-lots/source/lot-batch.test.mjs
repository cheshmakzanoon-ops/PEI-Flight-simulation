import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {BufferAttribute,BufferGeometry,Matrix4} from 'three';
import {buildKensingtonLotBatch as make} from './lot-batch.ts';
const d=process.env.EXACT_KENSINGTON_OLD,plan=JSON.parse(read(new URL('./LOT-PLAN.json',import.meta.url)));
const attrs=[['position',3],['normal',3],['uv',2],['color',3],['topFlag',1],['facadeStyle',1]];
const m=new Matrix4().makeTranslation(-35005.16259676461,0,6886.095655302002);
function old(){
 const g=new BufferGeometry();
 for(const [n,w]of attrs){
  const bytes=Uint8Array.from(read(join(d,'old.'+n)));
  g.setAttribute(n,new BufferAttribute(n==='facadeStyle'?bytes:new Float32Array(bytes.buffer),w));
 }
 return g;
}
test('exact three source walls are replaced with one material batch; all roofs, IDs, and other triangles live',async()=>{
 const g=old(),x=await make(g,m,plan);assert(x);
 assert.equal(x.tris,182);assert.equal(x.nativeMaterialBuckets,1);
 assert(!x.group.parent&&!x.group.visible);
 assert.equal(x.residual.index.count,28668);
 const removed=plan.owners.flatMap(o=>Array.from({length:6},(_,i)=>o.begin+i)).sort((a,b)=>a-b);
 assert.deepEqual(x.removed,removed);
 assert.deepEqual([...x.residual.index.array],Array.from({length:28686},(_,i)=>i).filter(i=>!removed.includes(i)));
 for(const [n]of attrs){
  assert.notEqual(x.residual.getAttribute(n).array,g.getAttribute(n).array);
  assert.deepEqual(x.residual.getAttribute(n).array,g.getAttribute(n).array);
 }
 assert(x.group.children.every(c=>c.geometry.attributes.normal.count===c.geometry.attributes.position.count&&c.material.depthWrite&&c.material.depthTest));
 x.dispose();assert(!x.still()&&g.index===null);
});
test('changed chart, native source or installed index cannot prepare an old-row replacement',async()=>{
 const bad=structuredClone(plan);bad.owners[0].begin+=6;assert.equal(await make(old(),m,bad),undefined);
 const g=old();g.getAttribute('normal').array[2]+=.1;assert.equal(await make(g,m,plan),undefined);
 const i=old();i.setIndex([0,1,2]);assert.equal(await make(i,m,plan),undefined);
});
test('old ShaderLib standard anchors receive original high/low detail wall finish, no extra draw or resource', async()=>{
 const {ShaderLib}=await import('three');
 const built=await make(old(),m,plan);assert(built);
 const wall=built.group.children[0];assert(wall);
 const s={vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader,uniforms:{}};
 wall.material.onBeforeCompile(s,{});
 assert(s.vertexShader.includes('lotFacade=lotFacadeChart'));
 assert(s.fragmentShader.includes('abs(dFdx(fac))+abs(dFdy(fac))'));
 assert(s.fragmentShader.includes('ordinaryLotBand'));
 assert.equal(wall.geometry.attributes.lotFacadeChart.count,wall.geometry.attributes.position.count);
 assert.equal(wall.material.map,null);assert.equal(built.nativeMaterialBuckets,1);built.dispose();
});
