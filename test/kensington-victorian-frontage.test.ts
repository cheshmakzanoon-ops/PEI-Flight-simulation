import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BufferAttribute, BufferGeometry} from 'three';
import {qualifyVictorianStockQ} from '../src/render/kensington-victorian-e1-study/prepare-victorian-e1.ts';
import {composeVictorianE1, W331} from '../src/render/kensington-victorian-e1-study/victorian-e1-material.ts';
import {Q} from '../src/render/kensington-victorian-e1-study/stock-q-inputs.generated.ts';

function lookalike() {
 const out=new BufferGeometry();
 for(const [name,slot] of Object.entries(Q.baseBank)) {
  const values=slot.type==='u8' ? new Uint8Array(slot.bytes) : new Float32Array(slot.bytes/4);
  out.setAttribute(name,new BufferAttribute(values,slot.width));
 }
 return out;
}

test('the finish targets one pair of original triangles',()=>{
 assert.equal(W331.face[0],20358);
 assert.equal(W331.face[1]-W331.face[0],6);
 assert.equal(W331.face[0]%3,0);
 assert.ok(W331.face[1]<Q.count);
});

test('refuses a plausible stock-sized mesh whose six buffers do not match',async()=>{
 const mesh=lookalike();
 const prior=mesh.getAttribute('position');
 assert.equal(await qualifyVictorianStockQ(mesh,()=>true),undefined);
 assert.equal(mesh.getAttribute('position'),prior);
 assert.equal(mesh.index,null);
});

test('refuses partial, indexed, grouped and closed geometry before admitting any finish',async()=>{
 for(const mutate of [
  (g:BufferGeometry)=>g.setDrawRange(0,6),
  (g:BufferGeometry)=>g.setIndex([0,1,2]),
  (g:BufferGeometry)=>g.addGroup(0,6,0),
  (g:BufferGeometry)=>g.setAttribute('unexpected',new BufferAttribute(new Float32Array(3),1)),
 ]){
  const mesh=lookalike();
  mutate(mesh);
  assert.equal(await qualifyVictorianStockQ(mesh,()=>true),undefined);
 }
 assert.equal(await qualifyVictorianStockQ(lookalike(),()=>false),undefined);
 assert.equal(await qualifyVictorianStockQ(lookalike(),()=>{throw Error('retired');}),undefined);
});

test('a changed or unrelated shader does not receive the frontage modification',async()=>{
 const lookalike={vertex:'varying float roof,facade; facade=facadeStyle;',fragment:'varying float roof,facade; c*=.61+.51*k;'};
 assert.equal(await composeVictorianE1(lookalike,'raw'),undefined);
 assert.equal(await composeVictorianE1(lookalike,'linked'),undefined);
});
