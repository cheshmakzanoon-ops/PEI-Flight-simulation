import assert from 'node:assert/strict';
import{test}from'node:test';
import{readFileSync}from'node:fs';
import{createHash}from'node:crypto';
import{BufferGeometry,BufferAttribute}from'three';
import{SOURCE_264 as S}from'../src/render/summerside-building/signed-stock-facade.ts';
import{exactStockWallOmission}from'../src/render/summerside-building/omit-stock-wall.ts';
import{CASES}from'../src/render/summerside-building/cohort-indices.generated.ts';
const know=JSON.parse(readFileSync(new URL('./fixtures/summerside-facade/KNOWN-COHORT-INDEX.json',import.meta.url)));
const a=readFileSync(new URL('./fixtures/summerside-facade/KNOWN-S264-STOCK-P.bin',import.meta.url));
const stock=new Float32Array(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength)),hash=q=>createHash('sha256').update(Buffer.from(q.buffer)).digest('hex');
const deps={wharf:know.stockPins.map(x=>x.span),station:[know.railBounds]};
function build(rule){
 const g=new BufferGeometry(),p=new Float32Array(69906*3),f=new Float32Array(69906);
 p.set(stock,53523*3);g.setAttribute('position',new BufferAttribute(p,3));g.setAttribute('topFlag',new BufferAttribute(f,1));
 const skip=new Set();
 for(const [name,allowed]of Object.entries(rule.canonicalLaneStates))if(allowed)for(const [lo,hi]of deps[name])for(let i=lo;i<hi;i++)skip.add(i);
 if(skip.size){
  const rows=new Uint32Array(69906-skip.size);let at=0;
  for(let i=0;i<69906;i++)if(!skip.has(i))rows[at++]=i;
  g.setIndex(new BufferAttribute(rows,1));
 }
 return {geometry:g,current:()=>true,tile:S.tile,ordinal:S.ordinal,row:S.sourceRow,chunk:S.chunk,matrix:S.localM};
}
test('whole and each exact current old wharf/station lane keep every old omission and remove only the selected 24 points',async()=>{
 for(const [i,mode]of know.result.entries()){
  const owner=build(mode),old=owner.geometry.index;
  assert.equal(old?hash(old.array):null,CASES[i].priorSha);
  const a=await exactStockWallOmission(owner);assert(a&&a.valid());
  assert.equal(a.shape,CASES[i]);assert.equal(a.index.array.constructor,Uint32Array);
  assert.equal(hash(a.index.array),CASES[i].outSha);assert.equal(a.index.count,CASES[i].out);
  assert.equal(owner.geometry.index,old);
  if(old){old.needsUpdate=true;assert(!a.valid());}
 }
});
test('unrelated index of a known length and compatible shape is not an original cohort',async()=>{
 const o=build(know.result[1]);const a=o.geometry.index.array;a[7]=a[8];
 assert.equal(await exactStockWallOmission(o),undefined);
});
