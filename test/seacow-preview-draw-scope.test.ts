import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scopedMaterialDraw} from '../src/render/seacow-clay-preview/material-draw-scope.ts';
const make=()=>{
 const owner={},other={},paint={},stock={},capture=[];
 const raw=function(...args){assert.equal(this,port);capture.push(args);return args[3];};
 const port={renderBufferDirect:raw};
 return {owner,other,paint,stock,capture,raw,port,
  draw(o=owner,m=stock){return port.renderBufferDirect(0,1,2,m,o,null);}};
};
test('exact stock submission paints, peer unchanged, renderer hook returns to original',()=>{
 const x=make();
 const result=scopedMaterialDraw(x.port,()=>{assert.equal(x.draw(x.other),x.stock);assert.equal(x.draw(),x.paint)},x.owner,x.paint,a=>a[3]===x.stock,()=>true);
 assert.equal(result,'painted');assert.equal(x.port.renderBufferDirect,x.raw);
 assert.equal(x.capture.length,2);
});
test('foreign pair/cull/invalid authority are distinct outcomes with exactly one original submit',()=>{
 const x=make();let submits=0;
 assert.equal(scopedMaterialDraw(x.port,()=>{submits++;x.draw()},x.owner,x.paint,()=>false,()=>true),'fault');
 assert.equal(scopedMaterialDraw(x.port,()=>{submits++;x.draw(x.other)},x.owner,x.paint,()=>true,()=>true),'culled');
 assert.equal(scopedMaterialDraw(x.port,()=>{submits++;x.draw()},x.owner,x.paint,()=>true,()=>false),'stock');
 assert.equal(submits,3); assert.ok(x.capture.every(r=>r[3]===x.stock));
});
test('submit exception is transparent and original hook always restored',()=>{
 const x=make();
 assert.throws(()=>scopedMaterialDraw(x.port,()=>{x.draw();throw Error('renderer failure')},x.owner,x.paint,()=>true,()=>true),/renderer failure/);
 assert.equal(x.port.renderBufferDirect,x.raw);
});

test('actual opaque receiver is never painted into a shadow/transmission or foreign-camera target',()=>{
 const x=make(),candidateCamera={},scene={},offscreen={},seen=[];
 let current=null;
 const result=scopedMaterialDraw(x.port,()=>{
  current=offscreen;seen.push(x.port.renderBufferDirect(candidateCamera,scene,2,x.stock,x.owner,null));
  current=null;seen.push(x.port.renderBufferDirect({},scene,2,x.stock,x.owner,null));
  seen.push(x.port.renderBufferDirect(candidateCamera,scene,2,x.stock,x.owner,null));
 },x.owner,x.paint,a=>a[3]===x.stock,()=>true,a=>a[0]===candidateCamera&&a[1]===scene&&current===null);
 assert.deepEqual(seen,[x.stock,x.stock,x.paint]);assert.equal(result,'painted');
 assert.equal(x.port.renderBufferDirect,x.raw);
});
