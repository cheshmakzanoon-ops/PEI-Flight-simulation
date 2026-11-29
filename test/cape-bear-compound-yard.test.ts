import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

const dir=new URL('../tools/qa/',import.meta.url);
const open=(p:string)=>new URL(p,dir);
const data=(p:string)=>JSON.parse(readFileSync(open(p),'utf-8'));
const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('Cape Bear four supported historical crowns withdraw only their packed shades',()=>{
 const original=data('cape-bear-compound/cape-compound.json');
 const r=data('cape-bear-yard/exact-packed-caster-complement.json');
 const packed=gunzipSync(readFileSync(open('cape-bear-compound/cape-shadow-packed.bin.gz')));
 assert.equal(hash(packed),original.packedSHA256);
 const xyz=packed.subarray(0,original.packedVertices*28),ebo=packed.subarray(xyz.length);
 assert.equal(hash(xyz),r.allOriginalXYZUVRoleVertexSHA256);
 assert.equal(hash(ebo),r.allOriginalIndexSHA256);
 const absent=new Set<number>();
 for(const q of r.fourOwnedRemovedIntervals){
  const a=q.startTriangle,z=q.endTriangleExclusive;
  assert.equal(z-a,q.count);assert.equal(hash(ebo.subarray(6*a,6*z)),q.littleEndianIndicesSHA256);
  for(let j=a;j<z;j++){assert.ok(!absent.has(j));absent.add(j);}
 }
 assert.equal(absent.size,374);
 const k:Buffer[]=[],d:Buffer[]=[];
 for(let i=0;i<original.triangleCount;i++)(absent.has(i)?d:k).push(ebo.subarray(6*i,6*i+6));
 assert.equal(k.length,12129);assert.equal(hash(Buffer.concat(k)),r.keptIndicesSHA256);
 assert.equal(hash(Buffer.concat(d)),r.removedIndicesSHA256);
 const v=data('cape-bear-yard/recorded-compound-yard-close.json'),f=v.captures[0],s=f.score;
 assert.deepEqual(v.errors,[]);assert.deepEqual(v.outsideRequests,[]);
 assert.ok(f.pinExact&&s.alphaIdentical&&s.exactRestore&&s.yardSameDraws);
 assert.equal(f.glError,0);assert.equal(f.pins.length,27);
 assert.deepEqual([s.yardShadeRGB,s.yardCrownRGB,s.yardTotalRGB],[14934,9392,24003]);
 assert.deepEqual([s.yardShadeOutsideRGB,s.yardCrownOutsideRGB,s.yardFullyWetChangedRGB],[0,0,0]);
 assert.equal(s.yardFullyWetCount,9528);assert.equal(s.yardShadeTriDelta,374);
});
