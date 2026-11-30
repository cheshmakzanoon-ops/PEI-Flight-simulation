import assert from 'node:assert/strict';import {test}from'node:test';
import {readFileSync as read}from'node:fs';import {createHash}from'node:crypto';import{join}from'node:path';
import {BufferAttribute,BufferGeometry,Matrix4}from'three';
import {packMid,unpackMid,prepareKensingtonMidChart,chartName}from'./meter-chart.ts';
import {lineCoverage,repeatsCoverage,midMasks,graftMidWalls,intervals}from'./mid-material.ts';
const old=process.env.EXACT_KENSINGTON_OLD;assert(old,'provide exact native/CPU atlas fixture directory');
const plan=JSON.parse(read('COHORT.json')),H=b=>createHash('sha256').update(b).digest('hex');
function input(){
 const g=new BufferGeometry();
 for(const [k,a]of Object.entries(plan.lanes)){
  const b=Uint8Array.from(read(join(old,'old.'+k)));
  g.setAttribute(k,new BufferAttribute(k==='facadeStyle'?b:new Float32Array(b.buffer),a.width,false));
 }
 return g;
}
const M=()=>new Matrix4().fromArray(plan.matrix);
const sRGB=(r)=>r<=.0031308?r*12.92:1.055*Math.pow(r,1/2.4)-.055;
test('unchanged exact 12 q032122 owners, all nonselected/roof/special rows remain word-zero',async()=>{
 const g=input(),m=M(),q=await prepareKensingtonMidChart(g,m);assert(q);assert(q.still());
 assert.deepEqual(q.stats,{addedDraws:0,additionalTextures:0,newTriangles:0,carrierBytes:458976,selectedWalls:66});
 assert.deepEqual(q.sample.map(a=>a.id),[0,2,6,8,14,18,23,24,46,58,101,127]);
 assert.equal(q.sample.filter(f=>f.stories===2).length,6);assert.equal(new Set(q.sample.map(f=>f.finish)).size,3);
 assert.equal(g.getAttribute(chartName),undefined);assert.equal(g.index,null);
 const expected=new Map(q.sample.flatMap(r=>r.faces.flatMap(f=>{
  const d=unpackMid(f.words);
  assert(d&&d.tiers===r.stories&&d.family===r.finish);
  return Array.from({length:6},(_,i)=>[f.first+i,[f.widthM,f.baseY,f.eaveY,f.words]]);
 })));
 assert.equal(expected.size,396);
 const a=q.attribute.array;
 for(let i=0;i<plan.count;i++){
  if(expected.has(i)){
   assert.equal(g.getAttribute('topFlag').getX(i),0);assert.equal(g.getAttribute('facadeStyle').getX(i),0);
   assert.deepEqual(Array.from(a.slice(4*i,4*i+4)),expected.get(i));
  }else assert(a.subarray(4*i,4*i+4).every(v=>v===0));
 }
 for(const [name,r]of Object.entries(plan.lanes)){
  const a=g.getAttribute(name).array;assert.equal(H(Buffer.from(a.buffer,a.byteOffset,a.byteLength)),r.sha);
 }
 g.getAttribute('uv').needsUpdate=true;assert(!q.still());
});
test('reject manifest/alpha/type/foot/matrix tails instead of discovering new building roles',async()=>{
 const m=M(),wrong=structuredClone(plan);wrong.sample[0].s+=6;
 assert.equal(await prepareKensingtonMidChart(input(),m,wrong),undefined);
 const g=input();g.getAttribute('color').array[22]+=.001;assert.equal(await prepareKensingtonMidChart(g,m),undefined);
 const i=input();i.setIndex([0,1,2]);assert.equal(await prepareKensingtonMidChart(i,m),undefined);
 m.elements[12]+=.001;assert.equal(await prepareKensingtonMidChart(input(),m),undefined);
});
test('every legal packed chart mode is unique and exactly F32',()=>{
 const a=new Set();
 for(const tiers of [1,2])for(const family of [0,1,2])for(const flip of [0,1])
  for(const bays of [1,2,3,4])for(const pair of [0,1])for(let salt=0;salt<=63;salt++){
   const k={tiers,family,flip,bays,pair,salt},p=packMid(k);
   assert.deepEqual(unpackMid(Math.fround(p)),k);assert(!a.has(p));a.add(p);
  }
 assert.equal(a.size,6144);assert.equal(unpackMid(0),undefined);assert.equal(unpackMid(7),undefined);
});
test('box integration matches an independent subpixel sum across boundaries',()=>{
 let seed=8624102;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 let bound=0;for(let j=0;j<164;j++){
  const q=rand()*5-2,d=.02+rand()*2.14,a=rand()*.44,b=a+.08+rand()*.36;
  let counts=[0,0];const N=8192;
  for(let k=0;k<N;k++){
   const v=q+d*((k+.5)/N-.5),x=v-Math.floor(v);
   counts[0]+=Number(x>=a&&x<b);counts[1]+=Number(v>=a&&v<b);
  }
  bound=Math.max(bound,Math.abs(repeatsCoverage(q,d,a,b)-counts[0]/N),Math.abs(lineCoverage(q,d,a,b)-counts[1]/N));
  assert(repeatsCoverage(q,d,a,b)>=0&&repeatsCoverage(q,d,a,b)<=1);
 }
 assert(bound<.00075,bound);
 // Complete two-cycle measure stays the exact finite per-cycle mean.
 for(const k of intervals)assert(Math.abs(repeatsCoverage(-.713,2,k[0],k[1])-(k[1]-k[0]))<1e-14);
});
test('1–6px study retains lower/upper structure and fades near or below useful aperture scale',async()=>{
 const build=await prepareKensingtonMidChart(input(),M());assert(build);
 for(const r of build.sample)for(const f of r.faces){
  const q=[f.widthM,f.baseY,f.eaveY,f.words],d=unpackMid(f.words),w=f.widthM/d.bays,h=f.eaveY-f.baseY;
  const u=(d.flip?f.widthM-w*.42:w*.42),
   ym=f.baseY+1.23,loY=f.baseY+.22,hiY=f.baseY+h*.699;
  for(const px of [1,2,3,4,6]){
   const fx=w*.39/px,fy=1.11/px,a=midMasks(q,u,ym,fx,fy,570),b=midMasks(q,u,loY,fx,fy,570),
       up=midMasks(q,u,hiY,fx,fy,570);
   assert(a.weight>=.75&&a.pane0>b.pane0&&a.pane0>=.37&&a.pane+a.trim<=1.0000000001);
   assert(r.stories===1?up.pane1===0:up.pane1>=.12,[r.id,f.side,px,up]);
   const edgeU=(intervals[d.pair][0]+d.salt/63*.021-.0105)*2*w;
   const edge=midMasks(q,d.flip?f.widthM-edgeU:edgeU,f.baseY+.51+d.salt/63*.15,fx,fy,570);
   assert(edge.trim>.015,[r.id,f.side,px,edge]);
  }
  assert.equal(midMasks(q,u,ym,.012,.012,320).weight,0);
  assert.equal(midMasks(q,u,ym,2.1*w,4.2,630).weight,0);
  assert.equal(midMasks(q,u,ym,.3,.3,1400).weight,0);
  assert.equal(midMasks(q,u,ym,.3,.3,570,0),undefined);
 }
 assert(sRGB(.144)-sRGB(.062)>.125);
});
test('exact per-tile signed old shader ancestry, stock source/branches intact with only one packing lane',()=>{
 const v=read('reference/stock.vert','utf8'),f=read('reference/stock.frag','utf8');
 assert.equal(H(v),'5525932130cc7d2aa34bf5b58f83fb48b956fad3f60c6f617b39ca96e857875d');
 assert.equal(H(f),'3f9e34cf6b5792411a4e7452dc984a1870239cf5e75ed07b775ef2bd25745c92');
 const g=graftMidWalls(v,f);assert(g);
 assert.equal(graftMidWalls(g.vertexShader,g.fragmentShader),undefined);
 assert.equal(graftMidWalls(v,f.replace('uv2d/vec2(2.62,3.08)','uv2d/vec2(2.14,3.08)')),undefined);
 assert.equal(g.vertexShader.match(/attribute vec4 peiMidWallChart/g).length,1);
 assert.equal((g.fragmentShader.match(/uniform sampler/g)??[]).length,(f.match(/uniform sampler/g)??[]).length);
 const body=g.fragmentShader.slice(g.fragmentShader.indexOf('uniform float peiMidWallGain;')-1,g.fragmentShader.indexOf(' void main(){'));
 const noBody=g.fragmentShader.replace(body,'').replace('\n flat varying vec4 peiMidWall;','')
  .replace(' vec2 midFoot=vec2(.0001);if(peiMidWallGain>0.)midFoot=max(midFoot,vec2(fwidth(uv2d.x),fwidth(wp.y)));\n','')
  .replace('\n  if(peiMidWallGain>0.&&facade==0.&&peiMidWall.w>.5)c=midFinish(c,tint,midFoot,peiMidWall,k,d);','');
 assert.equal(noBody,f);
 assert(g.fragmentShader.indexOf('fwidth(uv2d.x),fwidth(wp.y)')<g.fragmentShader.indexOf('vec3 c=tint'));
});
