import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {BufferAttribute,BufferGeometry} from 'three';
import {cutGreenBay} from '../model/seat.ts';
import {greenBaySplit,transport} from './split.ts';
const args=process.argv.slice(2);
export const STOCK_SHA='e6ddcd76b6ea8aeae087426c6f9544e1ffcf9663af62cbc4c55565fae6cb1500';
export const sha=a=>createHash('sha256').update(a).digest('hex');
export function bring(stock){
 const text=read(join(stock,'STOCK-EXACT.json'));
 assert.equal(sha(text),STOCK_SHA);
 const source=JSON.parse(text);
 const shape=(name,Ctor)=>{
  const b=read(join(stock,name)),meta=source.staged[name];
  assert.equal(meta.sha256,sha(b));assert.equal(meta.content,Ctor.name);
  assert.equal(b.length,meta.length*Ctor.BYTES_PER_ELEMENT);
  return new Ctor(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 };
 const floorP=shape('ground-position.bin',Float32Array),idx=shape('ground-index.bin',Uint16Array);
 const g=new BufferGeometry();
 for(const [n,T,i,s] of [['position',Float32Array,3,false],['color',Float32Array,3,false],
 ['normal',Float32Array,3,false],['roadSurface',Int8Array,2,true]])
  g.setAttribute(n,new BufferAttribute(shape('road-'+n+'.bin',T),i,s));
 g.computeBoundingSphere();
 const road=source.road.origin,ground=source.receiver.origin;
 const floor=source.receiver.facets.map(v=>{
  const a=Array.from(idx.subarray(v.primitive*3,v.primitive*3+3));assert.deepEqual(a,v.index);
  return {primitive:v.primitive,xyz:a.map(i=>[floorP[i*3]+ground[0]-road[0],floorP[i*3+1],floorP[i*3+2]+ground[2]-road[2]])};
 });
 return {g,span:{start:source.road.subspan[0],end:source.road.subspan[1]},floor};
}
const buffer=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const metadata=g=>Object.fromEntries(Object.entries(g.attributes).map(([n,v])=>[n,{
 type:v.array.constructor.name,normalized:v.normalized,itemSize:v.itemSize,count:v.count,length:v.array.byteLength,sha:sha(buffer(v.array))}]));
if(args.length===3){
 const [stock,model,out]=args,{g,span,floor}=bring(stock),source=cutGreenBay(g,span,floor);
 const m={scope:'Detached CPU two-draw transport only; no scene, license change, program or render performed.',source:STOCK_SHA,sourceMode:'published ordinary useful stock owner with target siblings only after independently proven native; current real elevation remains untouched',
 limits:{oneExtraDraw:1,peerTypedABIIdentical:true,stockSiblingsMustUseExactSameMaterialPointerAndWorldMatrix:true,
 originalStockHasOriginalGeometryIdentityOnly:true,stockSplitHasNoNewPaintOrPositions:true,
 oldDrawOrderAndGLBlendMustTestInActualDevice:true},definition:transport,arms:{}};
 const baseline=metadata(g);
 const writeGeo=(k,g)=>{
  for(const [n,v] of Object.entries(g.attributes))write(join(out,k+'-'+n+'.bin'),buffer(v.array),{flag:'wx'});
 };
 let peerRef;
 for(const mode of ['stock-split','recut-neutral','seat']){
  const {peer,subject,originalOrdinal,dispose}=greenBaySplit(g,span,source.pieces,mode);
  const peers=metadata(peer),selected=metadata(subject);
  for(const [name,old] of Object.entries(g.attributes)){
   const present=peer.attributes[name];
   assert.equal(present.itemSize,old.itemSize); assert.equal(present.normalized,old.normalized);
   assert.equal(present.array.constructor,old.array.constructor);
   for(let i=0;i<present.count;i++){
    const from=originalOrdinal(i);
    for(let j=0;j<present.itemSize;j++)assert(Object.is(present.array[i*present.itemSize+j],old.array[from*old.itemSize+j]));
   }
   if(mode==='stock-split'){
    assert(Buffer.from(buffer(subject.attributes[name].array)).equals(buffer(old.array.slice(span.start*old.itemSize,span.end*old.itemSize))));
   }else{
    const alternate=read(join(model,mode+'-'+name+'.bin')),a=subject.attributes[name];
    assert(buffer(a.array).equals(alternate.subarray(span.start*a.itemSize*4,(span.start+a.count)*a.itemSize*4)));
   }
  }
  if(peerRef)assert.deepEqual(peers,peerRef);
  else {peerRef=peers;writeGeo('peer',peer);}
  assert(peer.boundingSphere.center.equals(g.boundingSphere.center));assert.equal(peer.boundingSphere.radius,g.boundingSphere.radius);
  writeGeo(mode,subject);
  m.arms[mode]={peer:peers,subject:selected,oldBounds:g.boundingSphere.toJSON?.()??{center:g.boundingSphere.center.toArray(),r:g.boundingSphere.radius},
   tightBounds:{center:subject.boundingSphere.center.toArray(),r:subject.boundingSphere.radius},
   totalTriangles:(peer.attributes.position.count+subject.attributes.position.count)/3};
  dispose();
 }
 m.original=baseline;write(join(out,'TWO-DRAW.json'),JSON.stringify(m,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({split:Object.fromEntries(Object.entries(m.arms).map(([k,v])=>[k,v.totalTriangles])),
   unchangedPeerBytes:Object.values(peerRef).reduce((a,p)=>a+p.length,0),
   selectedSeatedBytes:Object.values(m.arms.seat.subject).reduce((a,p)=>a+p.length,0),manifest:sha(read(join(out,'TWO-DRAW.json')))},null,2));
}
