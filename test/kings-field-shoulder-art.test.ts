import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
const root=new URL('../tools/art/kings-field-shoulder/',import.meta.url);
const file=(n:string)=>readFileSync(new URL(n,root));
const json=(n:string)=>JSON.parse(file(n).toString());
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('detached Kings geometry retains the exact sealed binary and every section',()=>{
 const pins=json('geometry/wire.json'),zip=file('geometry/farm-v2.bin.gz'),raw=gunzipSync(zip);
 assert.equal(sha(zip),'eb19bd79ace4d910eeafb9fc7edd260674768628fc104485e43b5ca9351c0092');
 assert.equal(raw.length,145100);assert.equal(sha(raw),'53fab1405dd628470c5fa12689787de077745911b01f2a78011805095c6aa996');
 let end=0;for(const part of pins.sections){assert.equal(part.offset,end);end+=part.bytes;assert.equal(sha(raw.subarray(part.offset,end)),part.sha256);}assert.equal(end,raw.length);
 assert.equal(sha(gunzipSync(file('geometry/parents.bin.gz'))),'14fb47a62c009222264436e165937dc05f758332694cddbb1fcc1833db7ee4c1');
 assert.equal(raw.readUInt32BE(0),0x4b465332);assert.deepEqual([0,1,2,3,4].map(i=>raw.readUInt32LE(4+i*4)),[1,2789,5560,9,16]);
});
test('original signed land and independent spatial score remain linked to one immutable candidate',()=>{
 const seal=sha(file('source/CANDIDATE-SHA256SUMS')),g=json('source/GEOMETRIC-V2.json'),c=json('source/COLLAR-V2-ATTRIBUTES.json'),j=json('source/HELD-ONE-SHOT.json');
 assert.equal(seal,'24d1fcb1c2835fb79378d66ab60a5e59c53f7a763514e182519983d3879fb500');assert.equal(j.candidateManifestSHA256,seal);
 assert.equal(j.candidateMeshSHA256,sha(file('source/mesh.json')));assert.equal(g.manifestSHA256,seal);assert.equal(g.continuousTwoMetreStripPass,true);
 assert.equal(c.everyStripVertexInheritedStockNormalExactly,true);assert.equal(j.area.largestCoherentSquareMetres,13258);
 assert.equal(j.heldPointsQualifiedDistinct,3405);assert.equal(j.heldUnique1mCells,1850);assert.equal(j.parentsWith32OrMoreMedians,9);
 assert.ok(j.stock.abs.P90>=1&&j.candidate.abs.P90<=.30);
});
test('two real normal-route measurements include exact rollback and zero independent exterior',()=>{
 const d=json('native/NATIVE-FINAL-REVIEW.json'),frames=d.frames;
 assert.equal(sha(file('native/native-receipt.json')),d.nativeReceiptSHA256);assert.equal(d.nativePass,true);
 assert.deepEqual(frames.map((x:{changedRGB:number})=>x.changedRGB),[7131,14813]);
 for(const f of frames){assert.ok(f.strongRGB>=500);assert.equal(f.netTris,5542);assert.equal(f.draws,144);
  assert.equal(f.alphaDeltaPixels+f.RGBOutOfDirectMarker+f.outOfIndependentNoPaddingWorldProjectionAll+f.outOfIndependentNoPaddingProjectionMarker,0);
  assert.ok(f.allThreeColourFramesSeparatelyArchived&&f.actualWorldMatrixInFrameReceipt&&f.reportedNativeExactRollback);}
});
