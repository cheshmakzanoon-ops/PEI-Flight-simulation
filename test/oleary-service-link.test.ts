import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {Group,Mesh} from 'three';
import {decodeServiceOfferPack} from '../src/render/oleary-service-link/service-pack.ts';
import {readServicePack} from '../src/render/oleary-service-link/load-service.ts';
import {leaseOriginalRuntimeGround} from '../src/render/oleary-service-link/ground-host.ts';

const authored=readFileSync(new URL('../src/render/oleary-service-link/service-candidate.bin',import.meta.url));
const copy=()=>Uint8Array.from(authored);
test('O’Leary road pack has exact four signed lanes and no mutable alias',async()=>{
 const input=copy(),p=decodeServiceOfferPack(input.buffer);input.fill(0);
 const bank=await p;assert.ok(bank);
 assert.deepEqual(Object.values(bank).map(a=>a.byteLength),[1728,1728,1728,288]);
 const s=new Int8Array(bank.roadSurface);
 assert.ok(s.every((n,i)=>i%2!==1||n===64));
 const corrupted=copy();corrupted[4]^=16;
 assert.equal(await decodeServiceOfferPack(corrupted.buffer),undefined);
});
test('O’Leary missing or transformed leaf returns no optional road',async()=>{
 const path=new URL('http://127.0.0.1:8123/assets/service-candidate.bin');
 const get=async(status:number,length=5472,encoding?:string)=>{
  const headers={'Content-Type':'application/octet-stream','Content-Length':String(length),
   ...(encoding?{'Content-Encoding':encoding}:{})};
  const response=new Response(status===404?null:copy(),{status,headers});
  Object.defineProperty(response,'url',{value:path.href});
  return readServicePack(new AbortController().signal,path,path.origin,async()=>response);
 };
 assert.ok(await get(200));
 assert.equal(await get(404,0),undefined);
 assert.equal(await get(200,5472,'gzip'),undefined);
 assert.equal(await get(200,5473),undefined);
});
test('O’Leary accepts cross-engine canonical pose, not same-F32 owner drift',()=>{
 for(const x of [-76162.88541797608,-76162.8854179761]){
  const scene=new Group(),g=new Mesh(),z=-22737.494404204066;scene.add(g);
  g.position.set(x,0,z);scene.updateMatrixWorld(true);
  const authority={receiver:()=>g.position.x===x&&g.position.z===z?g:undefined};
  const lease=leaseOriginalRuntimeGround(g,authority);assert.ok(lease?.current());
  g.position.x=x+.0001;scene.updateMatrixWorld(true);
  assert.equal(Math.fround(g.position.x),Math.fround(x));
  assert.equal(lease.current(),false);
  assert.equal(leaseOriginalRuntimeGround(g,authority),undefined);
 }
});
