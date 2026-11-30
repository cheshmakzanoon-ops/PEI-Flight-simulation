import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import * as T from 'three';
import {cutGreenBay,stageGreenBay} from './seat.ts';
const [from,out]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const receipt=read(join(from,'STOCK-EXACT.json'));
assert.equal(sha(receipt),'e6ddcd76b6ea8aeae087426c6f9544e1ffcf9663af62cbc4c55565fae6cb1500');
const r=JSON.parse(receipt),load=(name,Ty)=>{
 const b=read(join(from,name));
 assert.equal(sha(b),r.staged[name].sha256);
 assert.equal(r.staged[name].content,Ty.name);
 assert.equal(b.length,r.staged[name].length*Ty.BYTES_PER_ELEMENT);
 return new Ty(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
};
const P=load('road-position.bin',Float32Array),N=load('road-normal.bin',Float32Array),C=load('road-color.bin',Float32Array),S=load('road-roadSurface.bin',Int8Array);
const geo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(P,3))
 .setAttribute('normal',new T.BufferAttribute(N,3)).setAttribute('color',new T.BufferAttribute(C,3))
 .setAttribute('roadSurface',new T.BufferAttribute(S,2,true));
const GP=load('ground-position.bin',Float32Array),GE=load('ground-index.bin',Uint16Array);
const floor=r.receiver.facets.map(q=>{
 const ids=Array.from(GE.subarray(3*q.primitive,3*(q.primitive+1)));
 assert.deepEqual(ids,q.index);
 const xyz=ids.map(i=>[GP[i*3]+r.receiver.origin[0]-r.road.origin[0],GP[i*3+1],
  GP[i*3+2]+r.receiver.origin[2]-r.road.origin[2]]);
 return {primitive:q.primitive,xyz};
});
const span={start:r.road.subspan[0],end:r.road.subspan[1]};
const result=cutGreenBay(geo,span,floor);
const a=v=>[...v.xyz,v.edge,v.kind];
const audit={stock:result.parents.map(q=>q.map(a)),ground:floor.map(p=>p.xyz),terminals:result.terminals,
 changed:result.pieces.map(p=>({old:p.old,floor:p.floor,vertices:p.vertices.map(a),weight:p.weight,neutral:p.neutral})),
 originalGroundPrimitive:floor.map(p=>p.primitive),origin:r.road.origin};
const outFiles={};
const file=(n,a)=>{
 write(join(out,n),a,{flag:'wx'});
 outFiles[n]=sha(a);
};
const words=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const h=a=>sha(words(a));
const canonical=n=>Math.fround(Math.max(-1,n/127));
const same=(a,b)=>h(a)===h(b);
for(const mode of ['abi-only','recut-neutral','seat']){
 const g=stageGreenBay(geo,span,result.pieces,mode),add=g.attributes.position.count-geo.attributes.position.count;
 const offsets=[span.start,span.end+add];
 for(const name of ['position','normal','color','roadSurface']){
  const q=g.attributes[name],s=geo.attributes[name],h=q.itemSize;
  assert(q.array instanceof Float32Array&&!q.normalized&&q.count===5400+add);
  const old=name==='roadSurface'?Float32Array.from(s.array,canonical):s.array;
  if(mode==='abi-only')assert(same(q.array,old));
  else assert(same(q.array.slice(0,offsets[0]*h),old.slice(0,span.start*h))&&same(q.array.slice(offsets[1]*h),old.slice(span.end*h)));
  file(mode+'-'+name+'.bin',words(q.array));
 }
 g.dispose();
}
file('AUDIT.json',JSON.stringify(audit,null,2)+'\n');
const stats={stage:'CPU detached stock geometry split; never a browser, native promise or installed scenery',
 stockSHA256:sha(receipt),geometry:{roadSpan:span,roadVerts:geo.attributes.position.count,cutTriangles:result.pieces.length,oldTriangles:result.parents.length,
 totalTriangles:geo.attributes.position.count/3+result.pieces.length-result.parents.length,areaM2:result.diagnostic.originalProjectedM2,exactTwoTerminalEdges:true,
 joinEdges:result.joined,explicitOuterEdges:result.unpaired,witness:result.diagnostic},
 unchanged:{stock:'Original whole normalized signed Int8 remains untouched; off must use the same original object.',
 abi:'Peer position/color/normal byte-exact at all anchors; candidate whole roadSurface Float32 after exact SNORM mathematical values. Actual driver old/ABI-only and recut-neutral RGBA not proven.',
 source:'No texture, road floor, grade, route, cover/property/lanes or physics change; strict coplanar receiver cap only and static bounding.'},files:outFiles};
write(join(out,'MODEL.json'),JSON.stringify(stats,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...stats,files:undefined,geometry:{...stats.geometry,witness:{...stats.geometry.witness,areaByOriginalFaceAndReceiver:undefined}}},null,2));
