import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {candidateIndex} from '../src/render/summerside-block/lease.ts';
import {BLOCK} from '../src/render/summerside-block/authority.ts';
import {optionalSigned} from '../src/render/summerside-block/tail-reader.ts';
import {finishFaces148,seatFaces148} from '../src/render/summerside-block/finish148.ts';

const hash=(array:ArrayBufferView)=>createHash('sha256').update(new Uint8Array(array.buffer,array.byteOffset,array.byteLength)).digest('hex');
test('the new waterfront candidate keeps every prior indexed triangle, appending 90 inboard triangles',()=>{
 const before=candidateIndex(),after=candidateIndex(270);
 assert.equal(before.length,72249);
 assert.equal(after.length,72519);
 assert.equal(hash(after.subarray(0,before.length)),BLOCK.candidateE.sha);
 assert.deepEqual(after.slice(before.length),Uint32Array.from({length:270},(_,i)=>72564+i));
 assert.throws(()=>candidateIndex(269),/unexpected signed extension row count/);
});
test('a nonresponding or failed extension is optional, bounded and cancels its own wait',async()=>{
 const parent=new AbortController();
 let s:AbortSignal|undefined;
 const never=(signal:AbortSignal)=>{s=signal;return new Promise(()=>{});};
 assert.equal(await optionalSigned(parent.signal,never,10),undefined);
 assert.equal(s?.aborted,true);
 assert.equal(parent.signal.aborted,false);
 assert.equal(await optionalSigned(parent.signal,async()=>{throw Error('unavailable');},10),undefined);
 assert.deepEqual(await optionalSigned(parent.signal,async()=>({active:true}),10),{active:true});
 const other=new AbortController();
 const aborted=optionalSigned(other.signal,never,1000);
 await Promise.resolve();other.abort();
 assert.equal(await aborted,undefined);assert.equal(s?.aborted,true);
});
test('the new shader assigns only exact six-row wall faces, not the adjacent roof or earlier authored ID',()=>{
 const f={row:29544,origin:[1,2] as const,axis:[0,1] as const,width:9,foot:[1,2] as const,cap:[7,8] as const,
  family:1 as const,openings:[[1,3,5,6] as const],returns:[[.4,.51] as const]};
 assert.match(seatFaces148([f],12),/gl_VertexID>=29544&&gl_VertexID<29550.*sbSide=13/);
 const shader=finishFaces148([f],12);
 assert.match(shader,/sbSide>12&&dot\(normalW,cameraPosition-wp\)>0/);
 assert.match(shader,/if\(mouth\)discard/);
});

import {readFileSync} from 'node:fs';
import {SummersideBlock} from '../src/render/summerside-block/session.ts';
import {read148} from '../src/render/summerside-block/intake148.ts';
import {WATERFRONT_148 as PIN} from '../src/render/summerside-block/pin148.generated.ts';

test('the exact small cohort pack authenticates, contains five typed banks and draws only behind nine signed mouths',async()=>{
 const bytes=readFileSync('src/render/summerside-block/anonymous-waterfront-recesses.s148pack');
 assert.equal(hash(bytes),PIN.tail.gzip);
 assert.deepEqual(PIN.faces.map(x=>[x.row,x.openings.length]),[[29514,2],[29526,2],[29532,0],[29538,0],[29544,5]]);
 const p=new AbortController(),u=new URL('https://world.invalid/anon.s148pack');
 const response=(b:Buffer,status:number)=>{const r=new Response(b,{status});Object.defineProperty(r,'url',{value:u.href});return r;};
 const data=await read148(u,PIN,p.signal,u.origin,async()=>response(bytes,200));
 assert(data?.tail.sbLook);
 const counts=[0,0,0,0],art=data.tail.sbLook;
 for(let i=0;i<art.count;i++){
  counts[art.getX(i)]++;assert.equal(art.getY(i),4);assert.equal(art.getW(i),0);
  assert(art.getZ(i)===-1||art.getZ(i)>=.22&&art.getZ(i)<=.78);
 }
 assert.deepEqual(counts,[0,162,54,54]);
 for(const key of ['position','normal','color','uv','sbLook'])assert.equal(data.tail[key]?.count,270);
 assert.equal(await read148(u,PIN,p.signal,u.origin,async()=>response(Buffer.alloc(0),404)),undefined);
 const corrupt=Buffer.from(bytes);corrupt[25]^=3;
 assert.equal(await read148(u,PIN,p.signal,u.origin,async()=>response(corrupt,200)),undefined);
});
const settled=()=>new Promise(q=>setImmediate(q));
const source=()=>({mesh:{},wire:new ArrayBuffer(0),current:()=>true});
const candidate=()=>{
 let n=0;let compatible=true;
 return {readyNow:()=>n===0&&compatible,current:()=>n===0&&compatible,dispose:()=>n++,get disposals(){return n;},unready:()=>{compatible=false;}};
};
test('a true Begin uses the original four façades while separately canceling an unresolved optional pack',async()=>{
 const base=candidate(),extra=candidate(),f={},s=source();
 let finish:((x:typeof extra)=>void)|undefined,originalSignal:AbortSignal|undefined,extraSignal:AbortSignal|undefined;
 const actor=new SummersideBlock({},{},{},()=>true,async ({signal})=>{originalSignal=signal;return base;},({signal})=>{
  extraSignal=signal;return new Promise(q=>{finish=q;});
 });
 actor.afterDispatch(s,true,true);await settled();
 const latch=actor.begin(true,true);assert(latch);latch(f);
 assert.equal(originalSignal?.aborted,false);assert.equal(extraSignal?.aborted,true);
 finish?.(extra);await settled();
 assert.equal(extra.disposals,1);assert.equal(base.disposals,0);
 assert(actor.painter(f,true,()=>undefined));
 actor.reset();
 assert.equal(base.disposals,1);assert.equal(extra.disposals,1);
});
test('the larger work can replace only its own ready candidate at the real latch; failures leave original ready',async()=>{
 for(const fate of ['good','none','bad','error']){
  const old=candidate(),x=candidate(),f={},s=source();
  const actor=new SummersideBlock({},{},{},()=>true,async()=>old,async()=>{
   if(fate==='error')throw Error('optional failed');
   if(fate==='bad')x.unready();
   if(fate==='none')return;
   return x;
  });
  actor.afterDispatch(s,true,true);await settled();
  const latch=actor.begin(true,true);assert(latch);latch(f);
  assert.equal(old.disposals,fate==='good'?1:0);
  assert.equal(x.disposals,fate==='bad'?1:0);
  assert(actor.painter(f,true,()=>undefined));actor.reset();
  assert.equal(old.disposals,1);assert.equal(x.disposals,['good','bad'].includes(fate)?1:0);
 }
});
