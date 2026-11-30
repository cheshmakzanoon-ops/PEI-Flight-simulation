import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync as read} from 'node:fs';
import {box,periodic,packWall,addedWeight,makeLane,oldWall,compare,buildSeed,PROVINCIAL_WALL} from './facade.ts';
import {assess,kinds,sampleScales} from './evaluate.mjs';
test('conservative dot-free box/periodic footprints and translations',()=>{
 assert.equal(box(1,2,0,2),1);assert.equal(box(-1,1,0,2),0);
 for (const x of [-7.112,-.501,0,.35,.499,1,2.875,11.51,20.003]){
  assert(Math.abs(periodic(x,3,.13,.28)-.15)<1e-14);
  assert(Math.abs(periodic(x,1,.124,.53)-.406)<1e-14);
  const a=periodic(x,.27,.1,.2),b=periodic(x+1e-5,.27,.1,.2);
  assert(Math.abs(b-a)<=1e-5/.27+1e-13);
 }
});
test('stock returns exact object for roof/authored/nonliteral/far/unknown/not finite',()=>{
 const lane=packWall('house',11,5,17,1234,2),base={gain:1,roof:0,facade:0,d:420,lane};
 const old=Object.freeze([.121,.232,.343]),tint=Object.freeze([.256,.334,.345]);
 for(const c of [{gain:0},{gain:.99},{roof:1},{facade:11},{d:1050},{d:NaN},{lane:[0,0,0,0]},{lane:[209,220,0,3072]},{lane:[209,220,0,512.5]}])
  assert.equal(compare(old,tint,{...base,...c},1,1,.65,.65),old);
 assert.equal(compare(old,tint,base,NaN,1,.65,.65),old);
 for (const a of [0,8.6,52,520])assert.equal(addedWeight({...base,d:a}),1);
 assert(addedWeight({...base,d:1000})>0);
 assert(addedWeight({...base,d:1050-1e-4})<1e-12);
});
function actualQuad(){
 const pts=[[0,0],[8,0],[8,11],[0,11]],P=[],uv=[];
 for(let i=0;i<4;i++){
  const [x,z]=pts[i],[X,Z]=pts[(i+1)%4],W=Math.hypot(X-x,Z-z),a=i*.12,b=((i+1)%4)*.12;
  P.push(x,a,z,x,a+6,z,X,b+6,Z,x,a,z,X,b+6,Z,X,b,Z);
  uv.push(0,0,0,6,W,6,0,0,W,6,W,0);
 }
 return {P:new Float32Array(P),uv:new Float32Array(uv),roof:new Float32Array(24),facade:new Uint8Array(24)};
}
test('one bounded optional integer attribute from complete original exterior; invalid leases refuse',()=>{
 const a=actualQuad(),w={key:'x/7',kind:'residential',walls:[0,6,12,18].map((start,edge)=>({start,edge})),pureStockOnly:true,completeExterior:true};
 const orig=Buffer.from(a.P.buffer).toString('hex');
 const q=makeLane(a,[w]);
 assert.equal(q.bytes,192);
 assert(q.attribute.array instanceof Uint16Array);
 assert.equal(q.attribute.normalized,false);assert.equal(q.attribute.itemSize,4);
 assert.equal(q.walls,4);assert.equal(Buffer.from(a.P.buffer).toString('hex'),orig);
 assert.equal(makeLane(a,[{...w,walls:w.walls.slice(1)}]),undefined);
 assert.equal(makeLane(a,[{...w,completeExterior:false}]),undefined);
 assert.equal(makeLane(a,[w,{...w,key:'duplicate'}]),undefined);
 assert.equal(makeLane({...a,roof:new Float32Array(24).fill(1)},[w]),undefined);
 assert.equal(makeLane({...a,town:new Int16Array(72).fill(-100)},[w]),undefined);
 a.facade[6]=11;
 assert.equal(oldWall(a,6),undefined);assert.equal(makeLane(a,[w]),undefined);
});
test('shared palette/kernel source preserves stable no-texture, no random dither and old width derivatives',()=>{
 const raw=read(new URL('provincial-wall.glsl',import.meta.url),'utf8');
 assert.notEqual(raw.indexOf('@SWATCHES@'),-1);assert.equal(PROVINCIAL_WALL.indexOf('@SWATCHES@'),-1);
 assert.equal(/\bdither\(|texture\(|fract\(sin\(/.test(PROVINCIAL_WALL),false);
 assert(!/\bpow\(|\bsin\(/.test(PROVINCIAL_WALL));
 assert.equal(buildSeed('q/452'),buildSeed('q/452'));assert.notEqual(buildSeed('q/452'),buildSeed('q/452a'));
 const s=read(new URL('facade.ts',import.meta.url),'utf8');
 assert(s.indexOf('vec2 pfaAA=max(vec2(fwidth(uv2d.x),fwidth(wp.y))')>=0);
 assert(!s.includes('if(pfaW<1.)'));
});
for(const kind of kinds)test(kind+': frozen 0.25/0.65/1m projected footprint scales',()=>{
 for(const scale of sampleScales){
  const q=assess(kind,scale);
  assert(q.exactNeutral&&q.deterministic&&q.closed>5);
  assert(q.bounds[0]>=0&&q.bounds[1]<=.90);
  assert(q.strongRatio>=.25,JSON.stringify({kind,scale,q}));
 }
});
