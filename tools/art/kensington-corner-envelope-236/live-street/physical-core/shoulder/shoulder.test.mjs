import {test}from'node:test';import assert from'node:assert/strict';
import{readFileSync as read}from'node:fs';import{createHash}from'node:crypto';
import{BufferGeometry,BufferAttribute,Matrix4}from'three';
import{buildDetachedShoulder}from'./shoulder.ts';
import{prepareShoulderReceiver,SHOULDER_RENDER_CONTRACT as K}from'./receiver.ts';
import{graftPhysicalShoulder,strength}from'./finish.ts';
const q=read('FIT.json','utf8'),source=process.env.EXACT_STREET_LANES;assert(source);
const H=(x)=>createHash('sha256').update(x).digest('hex');
const arr=(t)=>Buffer.from(t.buffer,t.byteOffset,t.byteLength);
function original(){
 const g=new BufferGeometry();
 for(const [name,array,w]of [['position',Float32Array,3],['uv',Float32Array,2],['index',Uint16Array,1]]){
  const a=new BufferAttribute(new array(Uint8Array.from(read(source+'/ground-'+name+'.bin')).buffer),w);
  if(name==='index')g.setIndex(a);else g.setAttribute(name,a);
 }
 return g;
}
const model=()=>new Matrix4().fromArray(K.model);
test('frozen typed core proves six exact oppositely wound Q750 rails and four untouched parent edges',async()=>{
 const f=await buildDetachedShoulder(q);assert(f);
 assert.deepEqual(f.oldFaces,[12196,12197]);
 const {proof:p,neutral:n,candidate:c}=f;
 assert.deepEqual([p.topTriangles,p.neutralTriangles,p.capTriangles,p.railSegments,p.unalteredOuterEdges,p.terminalCrossSegments],[98,98,24,6,4,8]);
 assert(Math.abs(p.area-42.974001934629676)<1e-10);
 assert.equal(n.getAttribute('position').count,294);assert.equal(c.getAttribute('position').count,366);
 assert(n.getAttribute('shoulderChart').array.every(v=>v===0));
 const chart=c.getAttribute('shoulderChart').array;assert(chart.some((x,i)=>i%3===2&&x===1));
 assert(chart.subarray(294*3).every((x,i)=>i%3!==2||x===0));
});
test('both alternate terrain variants keep independent whole original P/UV bytes and unchanged E order',async()=>{
 const g=original(),m=model(),x=await prepareShoulderReceiver(g,m,q);assert(x);
 assert.equal(H(arr(x.oldIndexCopy())),K.sourceE);
 assert.equal(x.oldGeometry,g);assert(x.still());
 assert.equal(H(arr(g.index.array)),K.sourceE);
 assert.deepEqual(Array.from(x.untouchedIndexWordsCopy()),Array.from(g.index.array).filter((_,i)=>!K.removedFacets.includes(Math.floor(i/3))));
 for(const y of [x.neutral,x.seated]){
  assert.equal(H(arr(y.attributes.position.array.subarray(0,3*K.count))),K.sourceP);
  assert.equal(H(arr(y.attributes.uv.array.subarray(0,2*K.count))),K.sourceUV);
  assert.deepEqual(Array.from(y.index.array.subarray(0,75258)),Array.from(x.untouchedIndexWordsCopy()));
  assert.notEqual(y.attributes.position.array,g.attributes.position.array);
  assert(y.attributes.shoulderChart.array.subarray(0,K.count*3).every(v=>v===0));
 }
 assert.deepEqual(x.modelAnchor,K.model);
 const t=x.oldIndexCopy();t[0]^=1;assert.equal(H(arr(x.oldIndexCopy())),K.sourceE);
 g.attributes.uv.needsUpdate=true;assert(!x.still());x.dispose();g.dispose();
});
test('changed receiver P/E, exact model, or signed FIT must not produce any alternate',async()=>{
 let g=original(),m=model();g.attributes.position.array[3]+=.001;
 assert.equal(await prepareShoulderReceiver(g,m,q),undefined);
 g=original();g.index.array[12]^=1;assert.equal(await prepareShoulderReceiver(g,m,q),undefined);
 g=original();m.elements[12]+=.001;assert.equal(await prepareShoulderReceiver(g,m,q),undefined);
 assert.equal(await buildDetachedShoulder(q+'\n'),undefined);
});
test('optional finish keeps pure old toe/end/cap and gain zero, no duplicated texture or V9 overlay',()=>{
 const v=read(source+'/ground.vert','utf8'),f=read(source+'/ground.frag','utf8'),u=graftPhysicalShoulder(v,f);
 assert(u);assert(u.fragmentShader.indexOf('length(dFdx(p.xz))')<u.fragmentShader.indexOf('if(coast<0.)discard'));
 assert.equal((u.fragmentShader.match(/sampler2D/g)??[]).length,(f.match(/sampler2D/g)??[]).length);
 assert.equal(graftPhysicalShoulder(v,f+'\nuniform float kvGain;'),undefined);
 for(const [end,u,r,p,g]of [[15,.4,1,.2,1],[0,1,1,.2,1],[-15,.4,1,.2,1],[0,.2,0,.2,1],[0,.2,1,.2,0],[0,.2,1,2,1]])
  assert.equal(strength(end,u,r,p,g),0);
 assert(strength(0,.42,1,.2,1)>.99);
});
