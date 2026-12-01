import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {BufferAttribute,BufferGeometry} from 'three';
import {prepareStreetSurface} from '../src/render/summerside-street-grade/bank.ts';
const keys=[['P','position',Float32Array,3,false],['N','normal',Float32Array,3,false],['C','color',Float32Array,3,false],
 ['roadSurface','roadSurface',Int8Array,2,true],['crossingSlot','crossingSlot',Uint8Array,1,false]];
const h=u=>createHash('sha256').update(Buffer.from(u.buffer,u.byteOffset,u.byteLength)).digest('hex');
function data(foreignCrossing=false){
 const old=new BufferGeometry(),input={},s={},test={cut:[3,9],rows:12,replacementRows:6,sha:s};
 for(const [k,file,A,w,n]of keys){
  const a=A.from({length:12*w},(_,i)=>k==='crossingSlot'?(i===0?1:i===10?2:0):
   k==='roadSurface'?(i%2?64:9):i/17);
  const b=A.from({length:6*w},(_,i)=>k==='crossingSlot'?(foreignCrossing?1:0):k==='roadSurface'?(i%2?64:-9):i/81);
  const pre=a.slice(0,3*w),post=a.slice(9*w),c=A.from([...pre,...b,...post]);
  old.setAttribute(file,new BufferAttribute(a,w,n));input[k]=b;
  s[k]={prior:h(a),prefix:h(pre),replacement:h(b),suffix:h(post),composed:h(c)};
 }
 return {old,input,test};
}
test('local grading composes original typed road and keeps mapped crossings on exact old triangles',async()=>{
 const {old,input,test}=data();
 const result=await prepareStreetSurface(old,input,test,()=>true);assert(result);
 assert.equal(result.geometry.index,null);assert(result.current());
 assert.equal(h(result.geometry.attributes.position.array),test.sha.P.composed);
 assert.deepEqual([...result.geometry.attributes.crossingSlot.array],[1,0,0,0,0,0,0,0,0,0,2,0]);
 assert.equal(result.geometry.attributes.roadSurface.normalized,true);
 old.attributes.roadSurface.needsUpdate=true;assert.equal(result.current(),false);result.dispose();
});
test('no local replacement if crossing invented or a single signed old/source word wrong',async()=>{
 const {old,input,test}=data(true);
 assert.equal(await prepareStreetSurface(old,input,test,()=>true),undefined);
 const valid=data();valid.old.attributes.color.array[2]=1;
 assert.equal(await prepareStreetSurface(valid.old,valid.input,valid.test,()=>true),undefined);
 const third=data();third.input.P[3]=7;
 assert.equal(await prepareStreetSurface(third.old,third.input,third.test,()=>true),undefined);
});
test('in-flight/late generation does not install this surface',async()=>{
 const {old,input,test}=data();let at=0;
 assert.equal(await prepareStreetSurface(old,input,test,()=>++at===1),undefined);
});

import {readFileSync} from 'node:fs';
import {readExactSummerGrade} from '../src/render/summerside-street-grade/packet.ts';
import {retainRoadBounds,SpinnakersStreet} from '../src/render/summerside-street-grade/session.ts';
const packet=()=>Uint8Array.from(readFileSync(new URL('../src/render/summerside-street-grade/spinnakers-street.rgpack',import.meta.url)));
test('signed local grade contains exactly 399 unpainted surface triangles and rejects altered transport',async()=>{
 const p=packet(),a=await readExactSummerGrade(p);
 assert(a&&a.P.length===1197*3&&a.N.length===1197*3&&a.C.length===1197*3);
 assert(a.roadSurface instanceof Int8Array&&a.roadSurface.length===1197*2);
 assert.equal(a.crossingSlot.length,1197);assert(a.crossingSlot.every(x=>x===0));
 p[12]^=1;
 assert.equal(await readExactSummerGrade(p),undefined);
 assert.equal(await readExactSummerGrade(p.subarray(0,p.length-5)),undefined);
});
test('the new surface keeps the stock geometry center and rejects out-of-bound edits',()=>{
 const old=new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array([-1,0,0,1,0,0,0,0,0]),3));
 old.computeBoundingBox();old.computeBoundingSphere();
 const next=new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array([-.25,0,0,.25,0,0,0,0,0]),3));
 assert.equal(retainRoadBounds(old,next),true);
 assert.notEqual(next.boundingSphere,old.boundingSphere);
 assert.deepEqual(next.boundingSphere,old.boundingSphere);
 next.attributes.position.setX(1,1.1);
 assert.equal(retainRoadBounds(old,next),false);
});
test('missing or not ready launches normal drawing only, if both peers are unavailable',()=>{
 const seat=new SpinnakersStreet<object>(),flight={};
 assert.equal(seat.begin(true,()=>true),undefined);
 let draw=0;
 seat.draw(flight,()=>true,()=>undefined,()=>draw++);
 assert.equal(seat.state,'stock');assert.equal(draw,1);
 seat.reset();
 let lookups=0;
 seat.warm(()=>false,()=>{lookups++;return undefined;},()=>{lookups++;return undefined;});
 assert.equal(lookups,0);
});
