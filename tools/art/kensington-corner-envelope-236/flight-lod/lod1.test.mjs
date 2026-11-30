import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {REVISION,NoColorSpace,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter,ClampToEdgeWrapping,FrontSide} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readRGB} from './rgb-png.mjs';
const original=process.env.KENSINGTON_236_EXACT_STUDIO;
assert(original,'supply the exact independently archived studio GLB');
const H=x=>createHash('sha256').update(x).digest('hex'),B0=read(original),B1=read('models/broadway-236-corner-flight-lod1.glb'),
 r=JSON.parse(read('LOD1.json')),fixed='464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3';
const raw=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
function inspect(b){
 assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
 const length=b.readUInt32LE(12),a=20+length;
 assert.equal(b.readUInt32LE(16),0x4e4f534a);assert.equal(b.readUInt32LE(a+4),0x004e4942);
 assert.equal(a+8+b.readUInt32LE(a),b.length);assert.equal(length%4,0);
 const j=JSON.parse(b.toString('utf8',20,a)),v=j.bufferViews.map(x=>b.subarray(a+8+x.byteOffset,a+8+x.byteOffset+x.byteLength));
 let p=0;
 for(const s of j.bufferViews){
  assert(s.byteOffset%4===0&&s.byteOffset>=p&&s.buffer===0&&s.byteLength>0);
  for(const x of b.subarray(a+8+p,a+8+s.byteOffset))assert.equal(x,0);
  p=s.byteOffset+s.byteLength;
 }
 assert.equal(p,j.buffers[0].byteLength);
 return {j,v};
}
const A=inspect(B0),B=inspect(B1),im=A.j.images.map(i=>i.bufferView);
test('two exact immutable GLBs, 52 non-image sections byte-identical; same node/mesh/material/UV schema',()=>{
 assert.equal(H(B0),fixed);assert.equal(H(B0),r.originalSHA256);assert.equal(H(B1),r.flightLOD1SHA256);
 assert.equal(B1.length,1329188);assert.equal(B1.length,r.flightLOD1Bytes);
 for(const k of Object.keys(A.j))if(k!=='bufferViews'&&k!=='buffers')assert.deepEqual(A.j[k],B.j[k]);
 assert.deepEqual(A.j.samplers,[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}]);
 assert.deepEqual(im,[0,1,2,7,8,9]);
 const non=A.v.filter((_,i)=>!im.includes(i));
 assert.equal(H(Buffer.concat(non)),r.nonImageOrderedBytesSHA256);
 assert.equal(non.length,52);
 for(const [i,p] of A.j.bufferViews.entries()){
  const q=B.j.bufferViews[i];
  assert.deepEqual(Object.keys(p),Object.keys(q));assert.equal(p.buffer,q.buffer);assert.equal(p.target,q.target);
  if(im.includes(i))assert(!A.v[i].equals(B.v[i]));
  else{assert.equal(p.byteLength,q.byteLength);assert(A.v[i].equals(B.v[i]));}
 }
});
function levels(w,h){
 let sz=0,l=0;
 while(true){
  sz+=4*w*h;l++;if(w===1&&h===1)return [sz,l];w=Math.max(1,w>>1);h=Math.max(1,h>>1);
 }
}
const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const srgb=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
const enc=x=>Math.min(255,Math.max(0,Math.floor(x*255+.5)));
test('PNG CRC/independent decoder, per-role linear/scalar/vector filtering, and physically smaller total budgets',()=>{
 let old=0,sm=0,edge=0,norm=0;
 for(const [i,k]of im.entries()){
  const a=readRGB(A.v[k]),b=readRGB(B.v[k]),q=r.pngCases[i];
  assert.deepEqual([a.width,a.height],q.source);assert.deepEqual([b.width,b.height],q.lod1);
  assert.equal(a.width,b.width*2);assert.equal(a.height,b.height*2);
  assert.equal(H(A.v[k]),q.sourcePNG);assert.equal(H(B.v[k]),q.lodPNG);
  assert.equal(H(a.data),q.sourceDecodedRGB);assert.equal(H(b.data),q.lodDecodedRGB);
  const [o,no]=levels(a.width,a.height),[z,nz]=levels(b.width,b.height);
  old+=o;sm+=z;assert.equal(no,nz+1);
  for(let y=0;y<b.height;y+=7)for(let x=0;x<b.width;x+=9){
   const samples=Array.from({length:4},(_,i)=>Array.from(a.data.subarray(3*((y*2+(i>>1))*a.width+x*2+(i&1)),3*((y*2+(i>>1))*a.width+x*2+(i&1))+3)));
   const live=samples.filter(x=>x.some(Boolean));let e;
   const sum=k=>samples.reduce((s,x)=>s+k(x),0);
   if(q.role==='srgb')e=[0,1,2].map(k=>enc(srgb(sum(x=>linear(x[k]/255))*.25)));
   else if(q.role==='linear-packed')e=[0,1,2].map(k=>enc(sum(x=>x[k]/255)*.25));
   else{
    norm++;
    if(live.length===0)e=[0,0,0];else{

     const d=[0,1,2].map(k=>live.reduce((a,b)=>a+2*b[k]/255-1,0)),l=Math.hypot(...d);
     e=d.map(z=>enc(.5+.5*z/l));
    }
   }
   const idx=(y*b.width+x)*3;
   const result=Array.from(b.data.subarray(idx,idx+3));
   const delta=result.map((z,i)=>Math.abs(z-e[i]));
   assert(delta.every(x=>x===0||x===1&&q.role==='linear-packed'),'reference rounding differs by more than one code');
  }
  if(q.role==='unit-normal'){
   let mixed=0;
   for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){
    const a0=(y*2*a.width+x*2)*3;
    const idx=[a0,a0+3,a0+a.width*3,a0+a.width*3+3].filter(z=>a.data[z]||a.data[z+1]||a.data[z+2]);
    if(idx.length===0||idx.length===4)continue;
    mixed++;
    const d=[0,1,2].map(k=>idx.reduce((p,z)=>p+2*a.data[z+k]/255-1,0)),l=Math.hypot(...d),dst=(y*b.width+x)*3;
    for(let k=0;k<3;k++)assert.equal(b.data[dst+k],enc(.5+.5*d[k]/l));
   }
   assert.equal(mixed,q.mixedPadding2x2Blocks);edge+=mixed;
  }
 }
 assert.equal(old,35326968);assert.equal(sm,8828232);assert.equal(sm,r.memoryEstimate.newBytes);
 assert(sm<9_000_000&&norm>8000&&edge===396&&!r.memoryEstimate.nativeMeasured);
});
test('r187 GLTFLoader round-trip preserves every attribute, original material factors and six actual texture objects',async()=>{
 assert.equal(REVISION,'187');globalThis.self=globalThis;
 const bytes=[];
 globalThis.createImageBitmap=async blob=>{
  const data=await blob.arrayBuffer(),p=readRGB(Buffer.from(data));
  bytes.push(H(p.data));return {...p,close(){}};
 };
 const parse=async(x)=>{
  bytes.length=0;
  const z=(await new GLTFLoader().parseAsync(x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength),'')).scene,refs=new Set(),M=[];
  z.updateMatrixWorld(true);
  z.traverse(o=>{
   assert(o.matrixWorld.equals(z.matrixWorld));
   if(o.isMesh){
    M.push(o);
    const m=o.material;
    for(const name of ['map','normalMap','metalnessMap','aoMap','roughnessMap'])if(m[name])refs.add(m[name]);
    assert(m.side===FrontSide&&!m.transparent&&m.depthWrite&&m.depthTest&&m.opacity===1);
    if(m.map){
     assert(m.metalnessMap===m.roughnessMap&&m.metalnessMap===m.aoMap);
     assert(m.map.colorSpace===SRGBColorSpace&&m.normalMap.colorSpace===NoColorSpace&&m.roughnessMap.colorSpace===NoColorSpace);
    }
   }
  });
  assert.equal(M.length,13);assert.equal(refs.size,6);assert.equal(new Set([...refs].map(x=>x.source)).size,6);
  assert.equal(bytes.length,6);
  for(const t of refs){
   assert.equal(t.minFilter,LinearMipmapLinearFilter);
   assert.equal(t.magFilter,LinearFilter);
   assert(t.wrapS===ClampToEdgeWrapping&&t.wrapT===ClampToEdgeWrapping&&t.generateMipmaps&&!t.flipY);
  }
  return {M,refs,bytes:[...bytes]};
 };
 try{
  const a=await parse(B0),b=await parse(B1);
  assert.deepEqual(a.bytes.sort(),r.pngCases.map(x=>x.sourceDecodedRGB).sort());assert.deepEqual(b.bytes.sort(),r.pngCases.map(x=>x.lodDecodedRGB).sort());
  let N=0;
  for(let i=0;i<a.M.length;i++){
   const x=a.M[i],y=b.M[i];assert.equal(x.material.name,y.material.name);
   assert.deepEqual(x.material.color.toArray(),y.material.color.toArray());
   assert.deepEqual(x.material.normalScale.toArray(),y.material.normalScale.toArray());
   for(const k of ['roughness','metalness','aoMapIntensity','opacity','side','toneMapped'])assert.equal(x.material[k],y.material[k]);
   for(const k of ['position','normal','uv','color']){
    const g=x.geometry.getAttribute(k),h=y.geometry.getAttribute(k);
    assert.equal(g.itemSize,h.itemSize);assert.equal(g.count,h.count);assert(raw(g.array).equals(raw(h.array)));
   }
   N+=x.geometry.getAttribute('position').count/3;
   assert.deepEqual(x.matrixWorld.toArray(),y.matrixWorld.toArray());
   for(const q of [x,y]){q.geometry.dispose();q.material.dispose();}
  }
  assert.equal(N,5236);for(const q of [...a.refs,...b.refs])q.dispose();
 }finally{delete globalThis.self;delete globalThis.createImageBitmap;}
});
