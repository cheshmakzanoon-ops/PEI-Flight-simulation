import {strict as assert} from 'node:assert';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {gzipSync} from 'node:zlib';
import test from 'node:test';
import {assetName,fetchOptionalMatte} from '../src/render/georgetown-matte/load-optional.ts';

test('Georgetown authenticates the packed bytes after HTTP gzip transport',async()=>{
 const packed=await readFile(new URL('../public/'+assetName,import.meta.url));
 const outer=gzipSync(packed);
 assert.notEqual(outer.byteLength,packed.byteLength);
 let next:'identity'|'wrapped'|'bad'='wrapped';
 const server=createServer((req,res)=>{
  assert.equal(req.url,'/'+assetName);
  const copy=Buffer.from(packed);
  copy[copy.length-5]^=1;
  const wire=next==='identity'?packed:next==='bad'?gzipSync(copy):outer;
  if(next!=='identity')res.setHeader('Content-Encoding','gzip');
  res.setHeader('Content-Type','application/octet-stream');
  res.setHeader('Content-Length',wire.length);
  res.end(wire);
 });
 await new Promise<void>(done=>server.listen(0,'127.0.0.1',done));
 try{
  const address=server.address();assert.ok(address&&typeof address!=='string');
  const root=new URL(`http://127.0.0.1:${address.port}/`),page=new URL('?departure=georgetown-low',root);
  const load=()=>fetchOptionalMatte(root,page,new AbortController().signal,()=>true);
  const wrapped=await load();assert.ok(wrapped);
  next='identity';const direct=await load();
  assert.deepEqual(wrapped,direct);
  next='bad';assert.equal(await load(),undefined);
 }finally{
  server.closeAllConnections();
  await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
 }
});
