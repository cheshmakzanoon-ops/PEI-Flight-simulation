import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {makeCapeBearLanternV2} from '../tools/art/cape-bear-study/cape-bear-lantern-v2.ts';
import {capeDatedWindowBearing} from '../tools/qa/cape-bear-compound/dated-window-bearing.ts';
import {capeGroundSeal} from '../tools/qa/cape-bear-compound/ground-seal.ts';

const qa=(f:string)=>new URL('../tools/qa/cape-bear-compound/'+f,import.meta.url);

test('Cape Bear dated bearing rotates art only and retains the separately framed lower seal',()=>{
 const a=makeCapeBearLanternV2(),old=a.correctedGeometry,f=capeDatedWindowBearing(old);
 const measured=JSON.parse(gunzipSync(readFileSync(qa('cape-seal.bin.gz'))).toString());
 const before=capeGroundSeal(old,measured),after=capeGroundSeal(f,measured);
 try{
  assert.deepEqual(f.groups,old.groups);
  assert.deepEqual(f.getAttribute('uv').array,old.getAttribute('uv').array);
  for(const name of ['position','normal']){
   const x=old.getAttribute(name).array,y=f.getAttribute(name).array;
   assert.notEqual(x,y);
   for(let i=0;i<x.length;i+=3){
    assert.ok(Object.is(y[i],-x[i+2]));
    assert.ok(Object.is(y[i+1],x[i+1]));
    assert.ok(Object.is(y[i+2],x[i]));
   }
  }
  assert.equal(f.boundingBox!.min.y,old.boundingBox!.min.y);
  assert.equal(f.boundingBox!.max.y,old.boundingBox!.max.y);
  assert.equal(after.getAttribute('position').count,2860*3);
  // The patch is inserted at the end of the quiet-base material's group.
  const q=after.groups[2],prior=before.groups[2],n=40*3;
  for(const name of ['position','normal','uv']){
   const x=before.getAttribute(name),y=after.getAttribute(name);
   assert.deepEqual(x.array.slice((prior.start+prior.count-n)*x.itemSize,(prior.start+prior.count)*x.itemSize),
    y.array.slice((q.start+q.count-n)*y.itemSize,(q.start+q.count)*y.itemSize));
  }
 }finally{before.dispose();after.dispose();f.dispose();a.dispose();}
});

test('Cape Bear bearing native receipts stay on the visible art in both flying views',()=>{
 const runs=[['chase',[126,204]],['scenery',[566]]] as const;
 for(const [name,n]of runs){
  const receipt=JSON.parse(readFileSync(qa('recorded-bearing-'+name+'.json'),'utf8'));
  assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.outsideRequests,[]);
  assert.deepEqual(receipt.captures.map(f=>f.score.bearingRGB),n);
  for(const f of receipt.captures){
   assert.ok(f.pinExact&&f.score.exactRestore&&f.score.alphaIdentical);
   assert.equal(f.pins.length,25);assert.equal(f.glError,0);
   assert.equal(f.score.bearingExteriorRGB,0);assert.equal(f.score.changedKnownFullWaterRGB,0);
   for(const key of ['calls','order','triangles'])
    assert.equal(f.records.bearingPrior[key],f.records.sealed[key]);
  }
 }
});
