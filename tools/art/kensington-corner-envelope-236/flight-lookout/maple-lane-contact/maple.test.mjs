import assert from 'node:assert/strict';
import{BufferAttribute,BufferGeometry,Matrix4,PlaneGeometry,REVISION}from'three';
import{test}from'node:test';
import{readFileSync as read}from'node:fs';
import{fixture}from'./fixture.mjs';
import{mapleRoadbedReceiver}from'./maple.ts';
import{exactMapleGroundSources,mapleGroundFinish,mapleFragment}from'./finish.ts';
const src=process.env.FLOOR_LANES;
const V=read(src+'/ground.vert','utf8'),F=read(src+'/ground.frag','utf8');
const raw=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
test('exact real F32/P, UV and indexed r187 receiver, independent arrays and original ordered prefix',async()=>{
 const {g,q}=await fixture();
 assert.equal(REVISION,'187');assert(q.still());
 assert.deepEqual(q.metrics.changedFaces,[12642,12643,12644]);assert.equal(q.metrics.verifiedExteriorEdges,5);
 assert.equal(q.metrics.additionalTriangles,526);assert.equal(q.metrics.innerSkirtTriangles,68);assert.equal(q.support.length,461);
 assert(q.metrics.maxLift>.66&&q.metrics.maxLift<.67);assert(q.metrics.maxSideGrade>.34&&q.metrics.maxSideGrade<.35);
 assert.deepEqual(raw(q.originalIndices()),raw(g.index.array));
 for(const alt of [q.neutral,q.raised]){
  assert(alt instanceof BufferGeometry);assert.notEqual(alt,g);
  for(const k of Object.keys(g.attributes)){
   const a=g.getAttribute(k),b=alt.getAttribute(k);
   assert.notEqual(a,b);assert.notEqual(a.array.buffer,b.array.buffer);
   assert.deepEqual(raw(a.array),raw(b.array).subarray(0,a.array.byteLength));
   const carrier=alt.getAttribute('mapleRoadbedChart');
   assert(carrier.array.subarray(0,a.count*4).every(x=>Object.is(x,0)));
  }
  assert.notEqual(g.index.array.buffer,alt.index.array.buffer);
  const e=raw(g.index.array),prefix=Buffer.concat([e.subarray(0,12642*6),e.subarray(12645*6)]);
  assert.deepEqual(prefix,raw(alt.index.array).subarray(0,prefix.length));
  assert(alt.index.array.slice(prefix.length/2).every((x,i)=>x===12769+i));
 }
 const origP=raw(g.getAttribute('position').array).toString('hex');
 q.raised.getAttribute('position').array[0]+=3.;q.dispose();
 assert.equal(raw(g.getAttribute('position').array).toString('hex'),origP);
});
test('old lease pins buffers/refs/version/anchor and does not assume ancient signed CPU version counters',async()=>{
 const {g,M,q,fit,pre}=await fixture();
 const lane=g.getAttribute('position');lane.needsUpdate=true;
 assert(!q.still());q.dispose();
 const latest=await mapleRoadbedReceiver(g,M,fit,pre);assert(latest?.still());
 lane.array=new Float32Array(lane.array);assert(!latest.still());latest.dispose();
 const next=await mapleRoadbedReceiver(g,M,fit,pre);assert(next?.still());
 g.setAttribute('position',new BufferAttribute(g.getAttribute('position').array,3));assert(!next.still());next.dispose();
 const x=await mapleRoadbedReceiver(g,M,fit,pre);assert(x?.still());
 M.elements[12]-=7.275957614183426e-12;assert(!x.still());assert.equal(await mapleRoadbedReceiver(g,M,fit,pre),undefined);
 x.dispose();
});
test('wrong source, anchors, modified input bits, mesh ABI, index shape and render ranges fail closed',async()=>{
 const {g,M,q,fit,pre}=await fixture();q.dispose();
 for(const [G,m,a,b] of [[g,new Matrix4(),fit,pre],[g,M,fit+' ',pre],[g,M,fit,pre+' '],
 [new PlaneGeometry(1,1,111,112),M,fit,pre],[new BufferGeometry(),M,fit,pre]])assert.equal(await mapleRoadbedReceiver(G,m,a,b),undefined);
 const uv=g.getAttribute('uv'),prev=uv.array[37];uv.array[37]+=.002;
 assert.equal(await mapleRoadbedReceiver(g,M,fit,pre),undefined);uv.array[37]=prev;
 const n=g.getAttribute('normal');n.normalized=true;
 assert.equal(await mapleRoadbedReceiver(g,M,fit,pre),undefined);n.normalized=false;
 g.setDrawRange(3,75261);assert.equal(await mapleRoadbedReceiver(g,M,fit,pre),undefined);g.setDrawRange(0,Infinity);
 g.addGroup(0,6);assert.equal(await mapleRoadbedReceiver(g,M,fit,pre),undefined);g.clearGroups();
 g.index.array[1]++;
 assert.equal(await mapleRoadbedReceiver(g,M,fit,pre),undefined);
});
test('expand stock exact grammar; no extra draw, shade or texture authority in finish',async()=>{
 const x=await exactMapleGroundSources(V,F);assert(x);
 const {vertexShader:v,fragmentShader:f}=x;
 const mainV='attribute vec4 mapleRoadbedChart;varying vec4 mapleRoadbed;';
 const mainF='varying vec4 mapleRoadbed;uniform float mapleGroundGain;';
 assert.equal(v.replace('\n'+mainV+'\n','').replace('\nmapleRoadbed=mapleRoadbedChart;\n',''),V);
 assert.equal(f.replace('\n'+mainF+'\n','').replace('\n'+mapleFragment+'\n',''),F);
 assert.equal((mapleFragment.match(/texture|discard|gl_FragColor|dFdx|dFdy/g)||[]).length,1); // comment "texture period" only
 assert(mapleFragment.includes('if(mapleGroundGain>0.&&abs(mapleRoadbed.w)>.5&&mapleRoadbed.z>0.&&coast>=253.9)'));
 assert(f.indexOf('vec3 terrainDx=dFdx(p)')<f.indexOf('if(mapleGroundGain>0.'));
 assert.equal(await exactMapleGroundSources(V+' ',F),undefined);
 assert.equal(await exactMapleGroundSources(V,F.replace('1.);','1.0);')),undefined);
 assert.equal(mapleGroundFinish(V.replace('void main','void fake'),F),undefined);
 assert.equal(mapleGroundFinish(V,F+'\n#define SURVEY_LIGHT 1\n'),undefined);
 assert.equal(mapleGroundFinish(v,f),undefined);
});
