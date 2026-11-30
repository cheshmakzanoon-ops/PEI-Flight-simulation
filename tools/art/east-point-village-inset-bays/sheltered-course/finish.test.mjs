import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {finishSample,sourceRoles,roleList,COURSE_M,lapRelief,pointwiseOldLapMean} from './materials.ts';
import {W,Y,tw,th,edge,tile,glb,lane,decodePNG,H,makeUV,paired} from './portable.mjs';
const orig=read('original/east-193-inset.glb'),raw=read(paired.base),A=glb(orig),B=glb(raw),report=JSON.parse(read('FINISH.json'));
const {role,side,authored}=await sourceRoles(read('original/ORIGINAL.json'));
const u=new Float32Array(Uint8Array.from(lane(B,B.j.meshes[1].primitives[0].attributes.TEXCOORD_1)).buffer);
const embedded=i=>{const v=B.j.bufferViews[B.j.images[i].bufferView];return B.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);};
test('exact entire old BIN prefix, both 230 authored+protected triangle streams and all protected metadata',()=>{
 assert.equal(H(raw),report.output);assert.equal(H(A.bin),report.unchangedOldBinaryPrefix);assert(B.bin.subarray(0,A.bin.length).equals(A.bin));
 for(const k of ['nodes','scene','scenes'])assert.deepEqual(B.j[k],A.j[k]);
 assert.deepEqual(B.j.meshes[0],A.j.meshes[0]);assert.deepEqual(B.j.materials[0],A.j.materials[0]);
 assert.deepEqual(B.j.bufferViews.slice(0,A.j.bufferViews.length),A.j.bufferViews);
 assert.deepEqual(B.j.accessors.slice(0,A.j.accessors.length),A.j.accessors);
 const a=A.j.meshes[1].primitives[0],b=B.j.meshes[1].primitives[0];
 assert(!a.indices&&!b.indices);assert.equal(a.mode,b.mode);
 for(const k of ['POSITION','NORMAL','TEXCOORD_0']){assert.equal(a.attributes[k],b.attributes[k]);assert(lane(A,a.attributes[k]).equals(lane(B,b.attributes[k])));}
 assert.equal(b.attributes._SOURCE_COLOR,a.attributes.COLOR_0);assert(!('COLOR_0' in b.attributes));
 assert.equal(B.j.materials[1].alphaMode,'OPAQUE');assert.equal(B.j.materials[1].doubleSided,false);
 assert.equal(B.j.materials[1].pbrMetallicRoughness.metallicFactor,0);assert(!B.j.materials[1].extensions);
});
test('only measured metric charts produce local UV1 coordinates and both roles counted; L0–L4 stay in their tiles',async()=>{
 assert.deepEqual(u,makeUV(await sourceRoles(read('original/ORIGINAL.json'))));
 for(let i=0;i<660;i++){
  const [x,y]=tile(side[i],role[i]);
  assert(u[2*i]*W>x+edge&&u[2*i]*W<x+tw-edge&&u[2*i+1]*Y>y+edge&&u[2*i+1]*Y<y+th-edge);
  for(let m=0;m<=4;m++){const q=2**m,xx=(u[2*i]*W-x)/q-.5,yy=(u[2*i+1]*Y-y)/q-.5;
   assert(Math.floor(xx)>=0&&Math.ceil(xx)<tw/q&&Math.floor(yy)>=0&&Math.ceil(yy)<th/q);}
 }
});
test('two authored embedded PNGs reproduce, with physically finite dielectric roughness and no AO masks',()=>{
 assert.equal(B.j.images.length,2);assert.equal(B.j.samplers[0].minFilter,9987);
 for(let i=0;i<2;i++){const p=embedded(i);assert(p.equals(read(paired.maps[i])));assert.equal(H(decodePNG(p)),report.maps[i].decodedSHA);}
 const mr=decodePNG(embedded(1));assert.equal(mr.length,W*Y*3);
 for(let i=0;i<mr.length;i+=3)assert(mr[i]===255&&mr[i+1]>=Math.round(.18*255)&&mr[i+1]<=Math.round(.98*255)&&mr[i+2]===0);
});
test('original metric filter keeps coarse wood and weakly reflective glass, suppresses seam far from the plane',()=>{
 const near=[],far=[];
 for(let i=0;i<96;i++){const y=2.35+i*COURSE_M/96;near.push(finishSample('wall',0,3,y,4,9,.030,.020).linear[0]);
  far.push(finishSample('wall',0,3,y,4,9,.50,COURSE_M*4).linear[0]);}
 const variation=a=>Math.max(...a)-Math.min(...a);
 assert(variation(near)>.034&&variation(near)<.102,variation(near));assert(variation(far)<.013,variation(far));
 for(const r of roleList)for(const y of [0,.1,2.1,4.2]){
  const v=finishSample(r,1,1,y,-40,32,.05,.03);assert(v.linear.every(n=>n>=0&&n<=1));assert.equal(v.opacity,1);assert.equal(v.metalness,0);
 }
 const low=finishSample('glass',1,4,1.4,4,9,.07,.04),hi=finishSample('glass',1,4,3.5,4,9,.07,.04);
 assert(low.srgb[2]>=.34&&hi.srgb[2]<.49&&hi.srgb[2]>low.srgb[2]+.03); assert(low.roughness>.20&&hi.roughness<.30);
 const phases=Array.from({length:50},(_,k)=>finishSample('wall',1,k*.248,2.11,4,9,.030,.020).linear[0].toFixed(3));
 assert(new Set(phases).size>=15,'pattern too uniform or repeated');
});
test('actual Three GLTFLoader decodes positions and routes original two embedded textures through UV1 with correct color spaces',async()=>{
 let seen=0;
 // PNG decoding is deterministic CPU. The loader itself owns scene, geometry, material and sampler construction.
 const l=new GLTFLoader().register(p=>{p.loadImageSource=async (source)=>{const bytes=decodePNG(embedded(source)),rgba=new Uint8Array(W*Y*4);
  for(let i=0;i<W*Y;i++){rgba.set(bytes.subarray(3*i,3*i+3),i*4);rgba[4*i+3]=255;}
  seen++;return new T.DataTexture(rgba,W,Y);};return{name:'test-embedded-image-decoder'};});
 const ab=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),x=await l.parseAsync(ab,'');
 assert.equal(x.scene.children.length,2);assert.equal(seen,2);
 const [p,q]=x.scene.children;assert.equal(p.geometry.attributes.position.count,30);
 assert.deepEqual(q.geometry.attributes.position.array,authored.position);assert.deepEqual(q.geometry.attributes.normal.array,authored.normal);
 assert.deepEqual(q.geometry.attributes.uv.array,authored.uv);assert.deepEqual(q.geometry.attributes.uv1.array,u);
 assert(q.material.isMeshStandardMaterial&&!q.material.transparent&&q.material.opacity===1&&q.material.side===T.FrontSide);
 assert(!q.material.vertexColors&&!q.material.normalMap&&!p.material.map);
 assert.equal(q.material.map.channel,1);assert.equal(q.material.map.colorSpace,T.SRGBColorSpace);
 assert.equal(q.material.roughnessMap.channel,1);assert.equal(q.material.roughnessMap.colorSpace,T.NoColorSpace);
 assert.equal(q.material.map.minFilter,T.LinearMipmapLinearFilter);assert.equal(q.material.roughnessMap.minFilter,T.LinearMipmapLinearFilter);
});

const prev=read('prior/east-193-inset-weathered.glb'),V2=glb(prev);
const priorMap=i=>{const v=V2.j.bufferViews[V2.j.images[i].bufferView];return V2.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);};

test('V2 provenance, complete native model schema and typed non-texture prefix are byte-level protected',()=>{
 assert.equal(H(prev),'7bc5a1b9fb7dd5421e673e874a062869beb6f3686fe79195ef4edc2a1ddba125');
 assert.equal(H(read('prior/SOURCE.sha256')),'5d338493a305f3cca353276b02aaf39ec980de369943fbfc156c5ac55982ae04');
 assert.equal(H(read('prior/OUTPUT.sha256')),'bf8d4d2b748db58119b27934c9d40669e7bfb9f141df1179e843ec16cc7e3183');
 assert.equal(H(read('prior/STUDIO-V2-REF.json')),'0ae9c42c11c7e362d4a6974ee4c328755b201f6e762a9e198a343035a8be746d');
 const n=V2.j.bufferViews[V2.j.images[0].bufferView].byteOffset;
 assert.equal(B.j.bufferViews[B.j.images[0].bufferView].byteOffset,n);
 assert(B.bin.subarray(0,n).equals(V2.bin.subarray(0,n)));
 const normalize=j=>{const m=structuredClone(j);delete m.buffers[0].byteLength;
  for(const img of m.images){delete m.bufferViews[img.bufferView].byteLength;delete m.bufferViews[img.bufferView].byteOffset;}return m;};
 assert.deepEqual(normalize(B.j),normalize(V2.j));
 assert.equal(H(read('prior/MATERIAL-NATIVE-INDEPENDENT.json')),'5ca088f5c163daea62e77c57511d807b7ee26ae9cb6a76df99a7b587a13b36ac');
 assert.equal(H(read('prior/MATERIAL-STUDIO-PRELOCK.md')),'8341cee22593b79fc2f352a30328ea6d082abb91efcc001952e2d0568235fa99');
 for(let i=0;i<2;i++)assert.equal(H(priorMap(i)),JSON.parse(read('prior/FINISH.json')).maps[i].sha256);
});

test('only two wall-body chart islands change, not authored reveals, trim, ledges, panel or glass texels',()=>{
 for(let i=0;i<2;i++){
  const old=decodePNG(priorMap(i)),current=decodePNG(embedded(i));const changedRows=[0,0];
  for(let side=0;side<2;side++)for(let r=0;r<8;r++){
   const [x,y]=tile(side,r);
   for(let row=y;row<y+th;row++){
    const at=(row*W+x)*3,a=old.subarray(at,at+tw*3),b=current.subarray(at,at+tw*3);
    if(r!==0)assert(a.equals(b),[i,side,r,row].join(':'));
    else if(!a.equals(b))changedRows[side]++;
   }
  }
  assert(changedRows.every(n=>n>=32)); // both wall roles change; the separate L0 test defines optical scale
 }
});

test('feather profile is periodic, bounded and preserves its isolated per-course mean',()=>{
 const ref=pointwiseOldLapMean,linear=(v,a,b)=>Math.min(1,Math.max(0,(v-a)/(b-a)));
 const smooth=(v,a,b)=>{const z=linear(v,a,b);return z*z*(3-2*z);};
 const raw=(v,p)=>{const x=v-Math.floor(v);return smooth(x,p[0],p[1])-smooth(x,p[2],p[3]);};
 for(const exposure of [.62,.80,.98])for(const v of [-1.97,-.31,0,.13,.81,2.764]){
  for(const w of [.003,.078,.31,3,1,6]){
   const p=lapRelief(v,w,exposure),q=lapRelief(v+3,w,exposure);
   assert(Math.abs(p.light-q.light)<1e-11&&p.light>-.13&&p.light<.06&&p.shadow>=0&&p.shadow<=1);
   if(Number.isInteger(w))assert(Math.abs(p.light-ref)<1e-12);
   let sample=0;for(let i=0;i<4096;i++)sample+=raw(v+w*((i+.5)/4096-.5),[0,.044,.090,.204]);
   assert(Math.abs(p.shadow-sample/4096)<1e-6);
  }
 }
 for(const params of [[0,1,.61],[0,1,.99],[0,-1,.8],[NaN,1,.8]])assert.throws(()=>lapRelief(...params));
});

test('decoded wall texture has softer adjacent vertical contrast on both sides without globally washing out the substrate',()=>{
 const a=decodePNG(priorMap(0)),b=decodePNG(embedded(0));
 const lum=(buf,i)=>.2126*buf[i]+.7152*buf[i+1]+.0722*buf[i+2];
 const inspect=(q,[left,bottom])=>{
  let total=0,count=0;const shade=[],delta=[];
  for(let y=bottom+edge+1;y<bottom+th-edge;y++)for(let x=left+edge;x<left+tw-edge;x++){
   const i=3*(y*W+x),v=lum(q,i);total+=v;count++;shade.push(v);delta.push(Math.abs(v-lum(q,i-W*3)));
  }
  const p=(A,k)=>A[Math.floor((A.length-1)*k)];
  shade.sort((a,b)=>a-b);delta.sort((a,b)=>a-b);
  return {mean:total/count,sweep:p(shade,.99)-p(shade,.01),d99:p(delta,.99)};
 };
 for(let side=0;side<2;side++){
  const r=inspect(a,tile(side,0)),q=inspect(b,tile(side,0));
  assert(q.d99<r.d99*.87,JSON.stringify({side,r,q}));
  assert(Math.abs(q.mean-r.mean)<1&&q.sweep>10,JSON.stringify({side,r,q}));
 }
});
