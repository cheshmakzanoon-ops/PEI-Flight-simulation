/** Generate/verify actual detached typed wall faces and preserved original face index without graphics. */
import {readFileSync as read,writeFileSync,readdirSync}from'node:fs';
import assert from'node:assert/strict';
import {prepareTignishDepth,SOURCE_DIGESTS,sha256}from'./src/source.ts';
import {fragment,vertex}from'./src/material.ts';
const I=new URL('./input/',import.meta.url),OUT=new URL('./out/',import.meta.url);
const source=await prepareTignishDepth(Object.fromEntries(Object.keys(SOURCE_DIGESTS).map(k=>[k,read(new URL(k,I))])));
const g=source.makeGeometry(), attr=Object.entries(g.attributes);
const encoded=Object.fromEntries([
 ...attr.map(([k,a])=>[k,a.array]),['stock-complement',source.exactComplement()],
]);
const written={},lanes={};let totalBytes=0;
for(const [k,a]of Object.entries(encoded)){
 const bytes=Buffer.from(a.buffer),file=k+'.bin';
 written[file]=bytes;totalBytes+=bytes.byteLength;
 lanes[k]={file,values:a.length,scalar:a.constructor.name,normalized:false,bytes:bytes.byteLength,sha256:await sha256(bytes)};
}
const roots=JSON.parse(read(new URL('CURRENT-STOCK-REPLAY.json',I)));
assert.equal(roots.report.length,2);
for(const k of roots.report)assert.equal(k.complementESha256,lanes['stock-complement'].sha256);
const r={scope:source.scope,source:source.source,matrices:source.matrices,cells:source.ownerProof,
  triangleCount:g.getAttribute('position').count/3,oneStandaloneBatchMaterial:true,totalBytes,
  newArtBufferBytes:totalBytes-lanes['stock-complement'].bytes,lanes,
  stockProgramMetadata:source.stockProgramMetadata,
  material:{vertexSHA256:await sha256(Buffer.from(vertex)),fragmentSHA256:await sha256(Buffer.from(fragment)),shaderNativeLinked:false},
  historicalVisibilityIsNotAuthorization:true,
  opticalHOLD:'Do not use the old Tignish cuts to mount. Prior approximate independent prospect cannot isolate shared convincing recess silhouette at 1x across these three. Different scope needed.',
  sources:SOURCE_DIGESTS};
written['TIGNISH-DEPTH.json']=Buffer.from(JSON.stringify(r,null,2)+'\n');
if(process.argv[2]==='--emit'){
 assert.deepEqual(readdirSync(OUT),[]);for(const [k,b]of Object.entries(written))writeFileSync(new URL(k,OUT),b,{flag:'wx'});
}else if(process.argv[2]==='--verify'){
 assert.deepEqual(readdirSync(OUT).sort(),Object.keys(written).sort());for(const [k,b]of Object.entries(written))assert.deepEqual(read(new URL(k,OUT)),b);
}else throw Error('Use --emit or --verify');
console.log(JSON.stringify({noGPU:true,triangles:r.triangleCount,reportSha256:await sha256(written['TIGNISH-DEPTH.json']),newArtBufferBytes:r.newArtBufferBytes,strictStockIndices:r.lanes['stock-complement'].values}));
