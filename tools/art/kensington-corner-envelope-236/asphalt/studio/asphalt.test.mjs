import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {Scene,Mesh,REVISION,FrontSide,DoubleSide,DataTexture,RepeatWrapping,NoColorSpace,RGBAFormat,UnsignedByteType,
 LinearFilter,LinearMipmapLinearFilter,BufferAttribute,ShaderLib} from 'three';
import {asphaltAtlas,asphaltTextureBytes,asphaltHash,asphaltValue,atlasSize,grainPeriodM} from './asphalt-grain.ts';
import {chartPosition,shadeRoadCPU,makeAsphaltFinish,seatedRoadOriginal,exactRoadCarrierState,spliceAsphalt,ASF_HELPERS,ASF_COL,ASF_ROUGH,ASF_NORMAL} from './asphalt-finish.ts';
import {originalDetachedSurface,issueSeatedCarrier,LANES} from './seat-carrier.ts';
const H=b=>createHash('sha256').update(b).digest('hex');
const r=n=>JSON.parse(read(n)),source=r('DETACHED-CONTEXT.json'),seat=r('ROAD-SEAT.json'),lock=r('PAVED-CHART.json');
const G=r('EXPECTED-LANES.json'),C=lock.chart,base=seat.vertices[0].slice(3);
const small={dx:[.012,.003],dy:[.007,.017]},zero={dx:[0,0],dy:[0,0]};
const exact=(x,y,e=1e-12)=>assert(Math.abs(x-y)<=e,[x,y,e].join('/'));
const quant=(a,t)=>a.slice().sort((a,b)=>a-b)[Math.floor((a.length-1)*t)];
const view=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
test('closed, exact archived source role offers only a paved miniature: actual I8 rails and immutable crop receipt',()=>{
 assert.equal(REVISION,'187');
 assert.equal(H(read('ROAD-SEAT.json')),lock.seatSHA256);assert.equal(H(read('DETACHED-CONTEXT.json')),lock.contextSHA256);
 assert.equal(lock.sourceReceiptSHA256,source.sourceReceiptSHA256);assert.equal(source.source.roadPosition,lock.nativeRoadLanesSHA256.position);
 assert.equal(source.source.roadColor,lock.nativeRoadLanesSHA256.color);
 assert.equal(lock.nativeRoadLanesSHA256.roadSurface,'a38a02d9d4e31ec6f891d596e0e3ea0c9a0d3860b79b5f9a23de315457009f72');
 assert.equal(lock.sourceDrawOwner,'road:-7,1');assert.deepEqual(lock.sourceFaces,[638,639,640,641,642,643,644,645]);
 assert.equal(lock.nativeKindCode,64);assert.deepEqual(lock.nativeEdgeCodes,[-127,127]);
 assert(lock.maxPosition32PlusLaneErrorM<.000014&&lock.maxLaneErrorM<.000014);
 exact(C.halfWidthM,3.6,.000017);
 const chart=seat.vertices.map(row=>chartPosition(C,[row[0],row[2]]));
 for(let i=0;i<chart.length;i++){
  assert(Math.abs(chart[i][1])<=C.halfWidthM+.000014);
  assert.deepEqual(seat.vertices[i].slice(3).map(Math.fround),base.map(Math.fround));
 }
 exact(Math.min(...chart.map(x=>x[0])),lock.stationM[0]);exact(Math.max(...chart.map(x=>x[0])),lock.stationM[1]);
 for(const cap of lock.cappedUntaggedCropEndZ){
  const pts=seat.vertices.map((x,i)=>[x,chart[i]]).filter(([p])=>p[2]===cap);
  assert(pts.length>=3&&pts.some(([,p])=>Math.abs(p[1])<C.halfWidthM-1.0));
 }
});
function enroll(){
 const g=originalDetachedSurface(seat.vertices,true),m=seatedRoadOriginal(),mesh=new Mesh(g,m);
 mesh.receiveShadow=true;const world=new Scene();world.add(mesh);world.updateMatrixWorld(true);
 return {g,m,mesh,world};
}
test('stock seated P/N/RGB remain three original F32 carriers and exact versions, including invalidation',()=>{
 const {g,m,mesh}=enroll(),before=LANES.map(k=>g.getAttribute(k)),x=issueSeatedCarrier(g,mesh);
 for(const [i,k]of LANES.entries()){
  assert.equal(before[i].count,162);assert.equal(before[i].array.byteLength,1944);
  assert.equal(H(view(before[i].array)),G[k]);assert.equal(before[i].version,[0,1,0][i]);
 }
 const a=makeAsphaltFinish(C);assert(exactRoadCarrierState(m,a.material)&&x.exact(m)&&!x.exact(a.material));
 mesh.material=a.material;assert(x.exact(a.material));assert(LANES.every((v,i)=>g.getAttribute(v)===before[i]));
 mesh.material=m;
 const up=()=>x.exact(m);
 g.setDrawRange(0,159);assert(!up());g.setDrawRange(0,Infinity);assert(up());
 mesh.position.x=1;mesh.updateMatrixWorld(true);assert(!up());mesh.position.x=0;mesh.updateMatrixWorld(true);assert(up());
 g.attributes.color=new BufferAttribute(before[2].array.slice(),3);assert(!up());g.attributes.color=before[2];assert(up());
 g.getAttribute('normal').needsUpdate=true;assert(!up());
 a.dispose();x.release();g.dispose();m.dispose();
});
test('material canary: truly used literal defaults, disjoint old/finish resource, only prescribed mode settings',()=>{
 const b=seatedRoadOriginal(),f=makeAsphaltFinish(C,{witness:true}),u=makeAsphaltFinish(C);
 assert.equal(b.roughness,.92);assert.equal(b.metalness,0);assert.equal(b.side,FrontSide);assert.equal(b.opacity,1);
 assert(b.colorWrite&&b.depthWrite&&b.depthTest&&!b.transparent&&b.vertexColors&&!b.alphaToCoverage&&!b.polygonOffset&&!b.map);
 assert(exactRoadCarrierState(b,f.material));const ws=Object.create(null);
 const s={...ShaderLib.standard,uniforms:ws},o=b.version,p=b.customProgramCacheKey();
 f.material.onBeforeCompile(s,{});
 assert.equal(ws.sfRoadGain.value,0);assert.equal(ws.sfRoadWitness.value,0);
 assert.equal(ws.sfRoadGrain.value,f.grain);
 assert.equal(b.version,o);assert.equal(b.customProgramCacheKey(),p);assert.equal(b.map,null);
 assert(f.material.customProgramCacheKey()!==u.material.customProgramCacheKey());
 f.configure(1);assert.equal(ws.sfRoadGain.value,1);assert.equal(ws.sfRoadWitness.value,0);
 f.configure(0,1);assert.equal(ws.sfRoadGain.value,0);assert.equal(ws.sfRoadWitness.value,1);
 f.configure(0,-1);assert.equal(ws.sfRoadWitness.value,-1);
 assert.throws(()=>f.configure(1,1));assert.throws(()=>f.configure(-1));assert.throws(()=>u.configure(0,1));assert.throws(()=>f.configure(0,2));
 assert.throws(()=>makeAsphaltFinish({...C,along:[2,0]}));assert.throws(()=>makeAsphaltFinish({...C,halfWidthM:NaN}));
 f.material.side=DoubleSide;assert(!exactRoadCarrierState(b,f.material));f.material.side=FrontSide;assert(exactRoadCarrierState(b,f.material));
 f.material.color.setHex(0xaaccdd);assert(!exactRoadCarrierState(b,f.material));
 f.dispose();f.dispose();assert.throws(()=>f.configure(0));b.dispose();u.dispose();
});
test('grain is deterministic mip-filtered 3.2m procedural original; genuinely structured, not random pixel dither',()=>{
 const A=asphaltAtlas(),m=A.texture,B=A.bytes,S=atlasSize;
 assert(m instanceof DataTexture);assert.equal(m.image.width,S);assert.equal(m.image.height,S);assert.equal(B.length,4*S*S);
 assert.deepEqual(B,asphaltTextureBytes());assert.equal(H(B),G.atlas);assert.equal(grainPeriodM,3.2);
 assert.equal(m.colorSpace,NoColorSpace);assert.equal(m.format,RGBAFormat);assert.equal(m.type,UnsignedByteType);
 assert.equal(m.wrapS,RepeatWrapping);assert.equal(m.wrapT,RepeatWrapping);assert(m.generateMipmaps&&!m.flipY&&m.anisotropy===8);
 assert.equal(m.minFilter,LinearMipmapLinearFilter);assert.equal(m.magFilter,LinearFilter);
 const v=[], coarse=[], pair=[];
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  const Q=(x,y)=>B[4*((y%S+S)%S*S+(x%S+S)%S)];
  if((x%8===0)&&(y%8===0)){
   let sum=0;for(let i=0;i<8;i++)for(let j=0;j<8;j++)sum+=Q(x+i,y+j);coarse.push(sum/64);
  }
  if(x%4===0&&y%4===0){v.push(Q(x,y));pair.push(Math.abs(Q(x+1,y)-Q(x,y)));}
 }
 const d=quant(v,.95)-quant(v,.05),dcoarse=quant(coarse,.95)-quant(coarse,.05);
 assert(d>=50&&d<=110);assert(dcoarse<.43*d);assert(quant(pair,.50)<.30*d);
 assert(B.some((v,i)=>i%4===1&&v<96)&&B.some((v,i)=>i%4===2&&v>160));m.dispose();
});
test('full gain=0 and grazing fade return identical diffuse words and roughness; true longitudinal shoulders only',()=>{
 for(let i=0;i<400;i++){
  const x=[-43+i*.213,(-113+i*.973)%6-3],r=shadeRoadCPU(base,.92,x,small,C.halfWidthM,0);
  assert.strictEqual(r.rgb,base);assert.equal(r.rough,.92);assert.equal(r.rail,0);assert.equal(r.stone,0);
  const long=shadeRoadCPU(base,.92,x,{dx:[2.38,.43],dy:[1.48,.32]},C.halfWidthM,1,[.87,.34]);
  assert.strictEqual(long.rgb,base);assert.equal(long.rough,.92);assert.equal(long.rail,0);assert.equal(long.stone,0);
  const n=shadeRoadCPU(base,.92,x,small,C.halfWidthM,1,[.87,.34]);assert(n.rough>=.92&&n.rough<=.985);
 }
 let withRoadBoundary=0;
 for(let a=-37;a<=37;a+=.37){
  for(const side of [-1,1]){
   for(const d of [-.025,-.000034,0,.0065,.511,1.3,3.1])
    assert.equal(shadeRoadCPU(base,.92,[a,side*(C.halfWidthM-d)],zero,C.halfWidthM,1).rail,0);
   const x=[a,side*(C.halfWidthM-.193)];
   const n=shadeRoadCPU(base,.92,x,small,C.halfWidthM,1);
   const g=shadeRoadCPU(base,.92,x,{dx:[.043,.241],dy:[.021,.187]},C.halfWidthM,1,[.87,.34]);
   assert(n.rail>0&&n.rail<.82);assert.equal(g.rail,0);assert.equal(g.stone,0);
   withRoadBoundary+=n.rail;
  }
 }
 assert(withRoadBoundary>40);
});
test('continuous broad-weather plus interrupted low transverse repair, rail warmth does not fake a lane line',()=>{
 const samples=[],paint=[0,0,0];let strong=0,weak=0,min=1,max=0;
 for(let s=-35;s<38;s+=.071)for(let t=-3.1;t<=3.1;t+=.2){
  const f=shadeRoadCPU(base,.92,[s,t],{dx:[.053,.009],dy:[.012,.05]},C.halfWidthM,1);
  assert(f.rgb.every((x,i)=>x>base[i]*.69&&x<base[i]*1.30));
  f.rgb.forEach((x,i)=>paint[i]+=x);
  if(f.repair>.28)strong++;if(f.repair===0)weak++;
  min=Math.min(min,f.repair);max=Math.max(max,f.repair);samples.push(f.rgb[1]);
  const c=shadeRoadCPU(base,.92,[s+1e-5,t-2e-6],{dx:[.053,.009],dy:[.012,.05]},C.halfWidthM,1);
  assert(Math.abs(f.rgb[1]-c.rgb[1])<1e-6);
 }
 assert(min===0&&max>.60);assert(strong/samples.length>.02&&strong/samples.length<.36);assert(weak/samples.length>.2);
 assert(quant(samples,.90)-quant(samples,.10)>.007);
 const [R,g,B]=paint.map(x=>x/samples.length);assert(Math.abs(R-g)<.013&&Math.abs(B-g)<.009);
});
test('exact r187 anchor coverage, terminal endpoints after fog/dither, explicit gradients before branch',()=>{
 const V=ShaderLib.standard.vertexShader,F=ShaderLib.standard.fragmentShader,a=spliceAsphalt(V,F,true),b=spliceAsphalt(V,F,false);
 assert(a.fragmentShader.indexOf('if(abs(sfRoadWitness)>.5)')>a.fragmentShader.indexOf('#include <dithering_fragment>')&&
  a.fragmentShader.indexOf('if(abs(sfRoadWitness)>.5)')>a.fragmentShader.indexOf('#include <fog_fragment>'));
 const erase=(s,block)=>s.replace('\n'+block+'\n','');
 let k=b.fragmentShader;for(const s of [ASF_HELPERS,ASF_COL,ASF_NORMAL,ASF_ROUGH]){assert(k.includes(s));k=erase(k,s);}
 assert.equal(k,F);
 const section=ASF_COL.indexOf('if(sfAmt>0.)');
 assert([...ASF_COL.matchAll(/dFdx|dFdy/g)].every(x=>x.index<section));
 assert.equal([...ASF_COL.matchAll(/textureGrad\(/g)].length,2);
 assert(!/gl_FragDepth|discard|diffuseColor\.a\b|\btexture\(/.test(ASF_COL+ASF_NORMAL+ASF_ROUGH));
 assert(!/modelViewMatrix|gl_Position/.test(a.vertexShader.replace(V,''))||a.vertexShader.includes('sfRoadST'));
 assert(!b.fragmentShader.includes('gl_FragColor.rgb=sfRoadWitness'));
 assert.throws(()=>spliceAsphalt(V,F.replace('#include <color_fragment>',''),true));
 assert.throws(()=>spliceAsphalt(V,F+'\n#include <color_fragment>',true));
});
