import test from 'node:test';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import * as T from 'three';
import {georgetownAirOption} from '../src/render/georgetown-woodland-air/option.ts';
import {memberAt,ForestRosterLock} from '../src/render/georgetown-woodland-air/roster.ts';
import {FOREST_CELL_MASK,FOREST_KEY_SHA256} from '../src/render/georgetown-woodland-air/cells.ts';
import {makeForestAir,stockCrownMaterial,FOREST_SOURCE} from '../src/render/georgetown-woodland-air/material.ts';
import {leafVertex,leafFragment}from '../src/render/stock-crown-program.ts';import {opaqueCoverageBlend}from '../src/render/opaque-coverage-alpha.ts';import {treeRandom}from '../src/sim/tree-layout.ts';
import {landmarkPreviewCard}from '../src/app/landmark-preview-dispatch.ts';
const id='georgetownWoodlandAir',route='departure=georgetown-low',raw='?'+route+'&'+id+'=1',H=(v:Buffer|string)=>createHash('sha256').update(v).digest('hex');
function original(x:number,z:number){const px=Math.fround((x+treeRandom(x,z,11))*12),pz=Math.fround((z+treeRandom(x,z,84))*12),t=treeRandom(x,z,43),variant=t<.15?3:t<.36?2:t<.68?1:0;
 return[px,pz,variant,Math.fround(.79+treeRandom(x,z,21)*.45)];}
function buildTree(){const rows:number[][]=[];for(let j=0;j<48;j++)for(let i=0;i<48;i++){const n=j*48+i,r=original(4176+i,2864+j);assert.equal(memberAt(...r as [number,number,number,number]),FOREST_CELL_MASK[n>>>5]>>>(n&31)&1?n:-1);if(memberAt(...r as [number,number,number,number])>=0)rows.push(r);}return rows;}
test('only exact raw Georgetown departure and explicit one-time stock projection can opt in',()=>{
 for(const s of ['', '?'+route,'?'+id+'=1',raw+'&woodland3D',raw+'&stockCanopyLight',raw+'&'+id+'=1',raw+'&departure=wood-islands-harbour',raw+'&scenery=detail',raw+'&diagnostics=1',raw.replace(id,'%67'+id.slice(1)),raw+'&newFlag'])
  assert.deepEqual(georgetownAirOption(s),{requested:false,stockSearch:s});
 assert.deepEqual(georgetownAirOption(raw),{requested:true,stockSearch:'?'+route});
 assert.deepEqual(georgetownAirOption(raw+'&scenery=standard&diagnostics'),{requested:true,stockSearch:'?'+route+'&scenery=standard&diagnostics'});
 const base='https://example.test/PEI/?'+route,card=landmarkPreviewCard(base,'georgetown-low')!;assert.equal(card.status,'available');assert.equal(georgetownAirOption(new URL(card.url!).search).requested,true);
 assert.equal(landmarkPreviewCard(base+'&'+id+'=1','georgetown-low')?.url,base);assert.equal(landmarkPreviewCard(base+'&woodland3D','georgetown-low')?.status,'blocked');
});
test('all 2,304 original cells, including 1,281 approved generated keys and all negatives',()=>{
 const rows=buildTree().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);assert.equal(rows.length,1281);
 assert.equal(H(Buffer.from(new Float32Array(rows.flat()).buffer)),FOREST_KEY_SHA256);
 assert.equal(H(Buffer.from(FOREST_CELL_MASK.buffer)),'5476c12e4351f296076a561bb782623fedf98c45ba342134479bdf6cfd331c9c');
 const [x,z,v,s]=rows[57];assert.equal(memberAt(x+.01,z,v,s),-1);assert.equal(memberAt(x,z,v,s+.001),-1);
});
test('revision-bound streaming reads only regular prefix, cached second call O(1), rejects stale version, unknown stem and altered shape',()=>{
 const p={stems:new Float32Array(135000),shapes:new Float32Array(180000),original:2,total:3,revision:12},vs={stem:1,shape:1,hedge:1};
 const rows=buildTree().slice(0,2);for(const [i,[x,z,v,s]] of rows.entries()){
  p.stems.set([x,12,z],i*3);p.shapes.set([11,Math.fround(11*(.83+.35*treeRandom(Math.floor(x/12),Math.floor(z/12),9)),),v,s],i*4);}
 p.stems.set([rows[0][0],99,rows[0][1]],6);p.shapes.set([999,900,1,0],8); // hedge outside regular prefix
 const w=new ForestRosterLock();assert.equal(w.check(p,vs),2);assert.equal(w.scans,1);assert.equal(w.check(p,vs),2);assert.equal(w.scans,1);
 assert.equal(w.check(p,{...vs,shape:2}),undefined);assert.equal(w.check({...p,stems:p.stems.slice()},vs),undefined);
 assert.equal(w.check({...p,revision:13,original:3},vs),undefined);
 assert.equal(w.check({...p,revision:13},vs),2);assert.equal(w.scans,3);
 p.shapes[1]+=1;assert.equal(w.check({...p,revision:14},{...vs,shape:2}),undefined);
 p.shapes[1]-=1;p.stems[0]+=.25;assert.equal(w.check({...p,revision:14},{...vs,stem:2}),undefined);
});
test('one borrowed approved material leaves stock texture version, alpha/depth/log path, sun and old material unchanged',()=>{
 const tex=new T.Texture();tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
 const m=new T.ShaderMaterial({vertexShader:leafVertex,fragmentShader:leafFragment,uniforms:{canopy:{value:tex},canopySun:{value:new T.Vector3(1,1,0).normalize()}},side:T.DoubleSide,alphaToCoverage:true,...opaqueCoverageBlend});
 const ver=[tex.version,tex.source.version];assert(stockCrownMaterial(m));const q=makeForestAir(m)!;assert(q&&q!==m);assert.equal(q.uniforms.canopy,m.uniforms.canopy);assert.equal(q.uniforms.canopySun,m.uniforms.canopySun);
 assert.equal(H(leafVertex),FOREST_SOURCE.vertex);assert.equal(H(leafFragment),FOREST_SOURCE.fragment);assert.deepEqual([tex.version,tex.source.version],ver);assert.equal(m.fragmentShader,leafFragment);assert(!q.fragmentShader.includes('forestPalette'));
 for(const s of ['if(a<.30)discard;','clamp((a-.30)*3.8,0.,1.)','#include <logdepthbuf_fragment>','#include <tonemapping_fragment>','#include <colorspace_fragment>'])assert(q.fragmentShader.includes(s));
 delete m.uniforms.canopy;assert(!stockCrownMaterial(m));assert.equal(makeForestAir(m),undefined);m.depthWrite=false;assert.equal(makeForestAir(m),undefined);q.dispose();m.dispose();tex.dispose();
});

test('authenticated forest body has hard input cap and incomplete/cancelled response stays stock',async()=>{
 const {readForestBytes}=await import('../src/render/georgetown-woodland-air/atlas.ts'),a=new AbortController();
 function stream(sizes:number[]){return new ReadableStream<Uint8Array>({start(c){for(const n of sizes)c.enqueue(new Uint8Array(n));c.close();}});}
 assert.equal((await readForestBytes(stream([18,142770]),a.signal))?.byteLength,142788);assert.equal(await readForestBytes(stream([142787]),a.signal),undefined);
 assert.equal(await readForestBytes(stream([142788,1]),a.signal),undefined);a.abort();assert.equal(await readForestBytes(stream([142788]),a.signal),undefined);
});

test('availability copy discloses exact trial viewport without granting consent',async()=>{const {landmarkPreviewCard}=await import('../src/app/landmark-preview-dispatch.ts');const c=landmarkPreviewCard('https://example.test/?departure=georgetown-low','georgetown-low');assert(c?.description.includes('1,200 × 760')&&c.description.includes('1×'));assert.equal(c.status,'available');});
