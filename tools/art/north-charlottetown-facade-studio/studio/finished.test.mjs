import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {Vector3,REVISION,SRGBColorSpace,NoColorSpace,LinearMipmapLinearFilter} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {formDetachedFacade} from './ancestry/deep-facade.ts';
import {formFinishedFacade,variants} from './finished-face.ts';
import {STYLES,setSurface} from './materials.ts';
import {readRGB,encodeRGB} from './png.mjs';
const H=x=>createHash('sha256').update(x).digest('hex');
const raw=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const exact=(a,b)=>assert(raw(a).equals(raw(b)));
const assets=(row)=>({b:read('dist/models/face-'+row+'.glb'),rec:JSON.parse(read('dist/models/face-'+row+'.json','utf8'))});
const front=(t,i)=>Array.from({length:3},(_,k)=>new Vector3().fromBufferAttribute(t,i+k));
const inside=(a,b,c,x,y)=>{
 const qq=(m,n)=>Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))*((n.x-m.x)*(y-m.y)-(n.y-m.y)*(x-m.x));
 return qq(a,b)>0&&qq(b,c)>0&&qq(c,a)>0;
};
test('exact old P/N and each opening; unchanged useful boundary in all 3 dimensions',()=>{
 assert.equal(REVISION,'187');
 for(const row of variants){
  const a=formDetachedFacade(row),b=formFinishedFacade(row,false);
  assert.deepEqual(a.openings,b.openings);assert.equal(a.width,b.width);assert.equal(a.top,b.top);assert.deepEqual(a.base,b.base);
  const A=a.mesh.geometry,B=b.mesh.geometry,N=b.oldCount;
  for(const lane of ['position','normal'])exact(A.attributes[lane].array,B.attributes[lane].array.subarray(0,N*3));
  assert.deepEqual(B.boundingBox.min.toArray(),A.boundingBox.min.toArray());assert.deepEqual(B.boundingBox.max.toArray(),A.boundingBox.max.toArray());
  assert.equal(B.boundingBox.min.z,Math.fround(-.22));assert.equal(B.boundingBox.max.z,Math.fround(.115));
  assert.equal(b.group.position.length(),0); assert.equal(b.openings.length,row===17?27:row===73?12:5);
  assert(!B.index&&B.groups.length<=12&&B.attributes.position.count/3<4500&&b.skins.length>3);
  a.dispose();b.dispose();b.dispose();
 }
 for(const bad of [-1,0,18,17.1,NaN,Infinity])assert.equal(formFinishedFacade(bad,false),undefined);
});
test('new bevels face outward, keep centres unfilled and introduce no overlapping raised skins',()=>{
 for(const row of variants){
  const b=formFinishedFacade(row,false),p=b.mesh.geometry.attributes.position,n=b.mesh.geometry.attributes.normal;
  const n0=new Vector3();
  for(let i=b.oldCount;i<p.count;i+=3){
   const t=front(p,i),a=t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0]));
   assert(a.lengthSq()>2e-15&&a.z>0);assert(a.normalize().dot(n0.fromBufferAttribute(n,i))>.99999);
   for(const o of b.openings)assert(!inside(...t,(o.xl+o.xr)*.5,(o.lo+o.hi)*.5),'masked original opening centre');
  }
  for(const [i,a]of b.skins.entries())for(const c of b.skins.slice(i+1)){
   assert(!(Math.min(a.xr,c.xr)>Math.max(a.xl,c.xl)&&Math.min(a.hi,c.hi)>Math.max(a.lo,c.lo)
            &&Math.min(a.z1,c.z1)>Math.max(a.z0,c.z0)), 'new raised trim overlaps a different true skin');
  }
  let ptr=0;for(const q of b.mesh.geometry.groups){assert(q.start===ptr&&q.count%3===0);ptr+=q.count;}
  assert.equal(ptr,p.count);b.dispose();
 }
});
test('authored three palettes distinctly vary with measured metre texture, independent of wall count',()=>{
 const T=[];
 for(const id of variants){
  const model=formFinishedFacade(id,false);
  const renderer=setSurface(STYLES[id],model),look=Array.from({length:150},(_,i)=>renderer(.557+i*.073,1.44+(i%29)*.015));
  assert(look.every(x=>x.length===6&&x.every(Number.isFinite)&&x[4]>=.63&&x[4]<=1&&x[5]>.88&&x[5]<=1));
  assert(look.some(x=>x[3]>.001)&&new Set(look.map(x=>Math.round(x[0]))).size>12);
  T.push(look.reduce((s,x)=>[s[0]+x[0],s[1]+x[1],s[2]+x[2]],[0,0,0]).map(x=>Math.round(x/150)));
  model.dispose();
 }
 assert.equal(T.length,3);
 assert(T[0][0]>T[0][1]+17&&T[1][1]>T[1][0]+10&&T[2][2]>T[2][0]+23);
 const sample=new Uint8Array([255,74,124,101,109,153,0,11,42,166,172,188]);
 assert.deepEqual(readRGB(encodeRGB(sample,2,2)),{width:2,height:2,data:sample});
});
test('exact built GLB byte/attrs and real Three loader: baked local material textures fully embedded',async()=>{
 const beforeSelf=globalThis.self,before=globalThis.createImageBitmap;
 const decoded=[];
 globalThis.self=globalThis;
 globalThis.createImageBitmap=async(blob)=>{
  const buffer=new Uint8Array(await blob.arrayBuffer());
  const x=readRGB(buffer);decoded.push({png:H(buffer),raw:H(x.data),width:x.width,height:x.height});
  return {...x,close(){}};
 };
 try{
  for(const row of variants){
   decoded.length=0;const s=assets(row),b=s.b,r=s.rec;
   assert.equal(H(b),r.sha256);assert.equal(b.length,r.byteLength);assert(b.length<6*1024**2);
   const L=b.readUInt32LE(12),doc=JSON.parse(b.toString('utf8',20,20+L));
   assert.equal(doc.images.length,3);assert(doc.images.every(x=>!x.uri&&x.mimeType==='image/png'&&Number.isInteger(x.bufferView)));
   assert(!doc.buffers[0].uri&&doc.samplers[0].minFilter===9987);
   const n=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),a=await new GLTFLoader().parseAsync(n,'');
   const roles=[];a.scene.traverse(m=>{if(m.isMesh)roles.push(m);});
   assert.equal(roles.length,r.partCount);
   const old=formDetachedFacade(row),f=formFinishedFacade(row,false);
   assert(r.originalPosition===H(raw(old.mesh.geometry.attributes.position.array)));
   assert(r.originalNormal===H(raw(old.mesh.geometry.attributes.normal.array)));
   assert.equal(decoded.length,3);
   for(const tex of r.materials){
    assert(decoded.some(x=>x.png===tex.sha256&&x.raw===tex.unencodedRGB&&x.width===tex.width&&x.height===tex.height));
   }
   const P=Buffer.concat(roles.map(x=>raw(x.geometry.attributes.position.array))),O=raw(f.mesh.geometry.attributes.position.array);
   assert(P.equals(O));
   for(const m of roles){
    assert(m.material.isMeshStandardMaterial&&!m.material.transparent);
    if(m.material.normalMap){
     assert(m.material.map?.colorSpace===SRGBColorSpace&&m.material.normalMap.colorSpace===NoColorSpace);
     assert(m.material.aoMap?.image&&m.material.roughnessMap?.image&&m.material.roughnessMap.colorSpace===NoColorSpace);
     assert(m.material.map.minFilter===LinearMipmapLinearFilter);
    }
    m.geometry.dispose();
   }
   const mapped=roles.find(q=>q.material.normalMap);assert(mapped&&mapped.material.normalMap.image.width===STYLES[row].dim[0]);
   old.dispose();f.dispose();
  }
 }finally{
  if(beforeSelf===undefined)delete globalThis.self;else globalThis.self=beforeSelf;
  if(before===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=before;
 }
});
