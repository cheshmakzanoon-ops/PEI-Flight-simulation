import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {BufferAttribute,BufferGeometry,IntType,InstancedBufferAttribute} from 'three';
import {prepareQueensOrdinaryProof as proof} from './queen-ordinary-roles.ts';
import {Q18} from './owner.generated.ts';
const data=process.env.QUEENS_Q718_FIXTURE;assert(data);
const make=()=>{
 const g=new BufferGeometry();
 for(const [key,p] of Object.entries(Q18.lanes)){
  const d=read(join(data,'q12000133.'+key));
  const Typed=globalThis[p.type];
  g.setAttribute(key,new BufferAttribute(new Typed(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength)),p.itemSize,false));
 }
 return g;
};
const s={tile:Q18.tile,source:Q18.exactChunkSHA256,matrix:Q18.stockMatrix,vertexShaderSHA256:Q18.stockProgram.vertex,
 fragmentShaderSHA256:Q18.stockProgram.fragment,available:true};
test('exact seven original lanes stay bit-identical and positive tags cover only 110 allowed upright side pairs',()=>{
 const g=make(),t=proof(g,s);
 assert(t);assert.equal(t.pairedWallCount,110);assert(!g.hasAttribute('tag'));
 assert.equal(t.tag.count,11043);assert.equal(t.tag.array.filter(v=>v>0).length,660);
 assert.deepEqual(new Set(t.tag.array.filter(v=>v>0)),new Set(Q18.rows.map(r=>r.row+1)));
 for(const r of Q18.rows)for(const [lo,hi]of r.pairs)for(let j=lo;j<hi;j++)assert.equal(t.tag.getX(j),r.row+1);
 assert(proof(g,s));g.dispose();
});
test('wrong whole owner, changed positions, shader/transform or already styled TownWalls fail closed',()=>{
 const g=make(),matrix=[...Q18.stockMatrix];matrix[12]+=.01;
 for(const w of [{tile:'q120010'},{matrix},{available:false},{source:'x'},{vertexShaderSHA256:'x'}])assert.equal(proof(g,{...s,...w}),undefined);
 const town=g.getAttribute('townWallFit'),i=Q18.rows[0].span[0];
 town.setX(i,1);assert.equal(proof(g,s),undefined);town.setX(i,0);
 const p=g.getAttribute('position'),x=p.getX(2);p.setX(2,x+.02);assert.equal(proof(g,s),undefined);p.setX(2,x);
 g.setDrawRange(0,11042);assert.equal(proof(g,s),undefined);g.dispose();
});

test('sparse matrix or mismatched stock GL metadata does not borrow a whole CPU owner',()=>{
 assert.equal(proof(make(),{...s,matrix:Array(16)}),undefined);
 for(const fault of ['normalized','int','instanced','morph','indirect']){
  const g=make(),x=g.getAttribute('townWallFit');
  if(fault==='normalized')x.normalized=true;
  if(fault==='int')x.gpuType=IntType;
  if(fault==='instanced')g.setAttribute('townWallFit',new InstancedBufferAttribute(x.array,3));
  if(fault==='morph')g.morphAttributes.position=[g.getAttribute('position')];
  if(fault==='indirect')g.setIndirect(g.getAttribute('townWallFit'));
  assert.equal(proof(g,s),undefined,fault);
 }
});
