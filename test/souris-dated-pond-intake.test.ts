import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {loadDatedPond} from '../src/render/souris-west-art/dated-pond/load-dated-pond.ts';
import {composeDatedPond} from '../src/render/souris-west-art/dated-pond/compose-dated-pond.ts';
const asset=pathToFileURL(realpathSync(fileURLToPath(new URL('../src/render/souris-west-art/dated-pond/dated-pond-shape.json',import.meta.url))));
const bytes=new Uint8Array(readFileSync(asset));
function fixture(fetch:typeof globalThis.fetch,origin=asset.origin) {
 const f=Object.getOwnPropertyDescriptor(globalThis,'fetch'),l=Object.getOwnPropertyDescriptor(globalThis,'location');
 Object.defineProperty(globalThis,'fetch',{configurable:true,value:fetch});
 Object.defineProperty(globalThis,'location',{configurable:true,value:{origin}});
 return ()=>{if(f)Object.defineProperty(globalThis,'fetch',f);else Reflect.deleteProperty(globalThis,'fetch');
  if(l)Object.defineProperty(globalThis,'location',l);else Reflect.deleteProperty(globalThis,'location');};
}
function response(body:Uint8Array,status=200,url=asset.href,declaredLength?:string) {
 const m=Math.trunc(body.length/2),sub=[body.slice(0,m),body.slice(m)];let read=0;
 return {status,url,ok:status>=200&&status<300,headers:{get:(k:string)=>k==='content-length'?declaredLength??null:null},
  body:{getReader:()=>({read:async()=>read<sub.length?{done:false,value:sub[read++]}:{done:true},
  cancel:async()=>{},releaseLock(){}})}} as unknown as Response;
}
test('dated warehouse source intake reads one bounded, exact-origin body without following redirects',async()=>{
 let calls=0;
 const restore=fixture(async (u,opt)=>{
  calls++;assert.equal(String(u),asset.href);assert.equal(opt?.redirect,'error');assert.equal(opt?.credentials,'same-origin');
  return response(bytes);
 });
 try{
  assert.equal(bytes.length,108090);
  const actual=await loadDatedPond(new AbortController().signal);assert(actual instanceof Uint8Array);assert.equal(actual.length,bytes.length);
  const h=(a:Uint8Array)=>createHash('sha256').update(a).digest('hex');assert.equal(h(actual),h(bytes));
  assert.equal(calls,1);
 }finally{restore();}
});
test('missing, redirected, truncated or oversized optional asset stays unavailable', async()=>{
 const oversized=new Uint8Array(bytes.length+1);oversized.set(bytes);
 for(const variant of [
  ()=>response(bytes,404),()=>response(bytes,200,'https://example.invalid/dated-pond.json'),
  ()=>response(bytes.subarray(0,bytes.length-1)),()=>response(oversized),
  ()=>response(bytes,200,asset.href,'100'),
 ]){
  const restore=fixture(async()=>variant());
  try{assert.equal(await loadDatedPond(new AbortController().signal),undefined);}
  finally{restore();}
 }
});
test('abort or foreign origin prevents requesting the optional warehouse altogether', async()=>{
 let calls=0;
 const signal=new AbortController();signal.abort();
 for(const [origin,s]of [[asset.origin,signal.signal],['https://example.invalid',new AbortController().signal]] as const){
  const restore=fixture(async()=>{calls++;return response(bytes);},origin);
  try{assert.equal(await loadDatedPond(s),undefined);}
  finally{restore();}
 }
 assert.equal(calls,0);
});
test('exact shape alone never grants ownership; malformed original or changed signed byte is rejected', async()=>{
 await assert.rejects(composeDatedPond(bytes,{}),/foreign owner or missing original bank/);
 const changed=bytes.slice();changed[100]^=1;
 await assert.rejects(composeDatedPond(changed,{}),/wrong detached shape bytes/);
});
