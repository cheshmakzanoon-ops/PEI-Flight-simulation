import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {bridgeSunNear,bridgeSunReceiverGeometry,bridgeSunWaterFragment,loadConfederationSun} from '../src/render/bridge-water-sun.ts';
import {visualBridgeAt,BRIDGE_LENGTH} from '../src/sim/confederation.ts';

test('the verified complete shadow atlas is authenticated before decompression',async()=>{
 const asset=await readFile(new URL('../src/render/confederation-sun.v1.u8.gz',import.meta.url));
 let asked='';
 const good=(async(url:string)=>{asked=url;return new Response(asset);}) as typeof fetch;
 const install=await loadConfederationSun('atlas',good);
 assert.equal(asked,'atlas');
 assert.equal(install?.length,8192*256);
 assert(install?.some(a=>a===255));
 const bad=Uint8Array.from(asset);bad[100]^=8;
 for(const f of [async()=>new Response(bad),async()=>new Response(null,{status:404}),async()=>{throw Error('offline');}] as typeof fetch[])
  assert.equal(await loadConfederationSun('atlas',f),undefined);
});
test('the receiver copies only 24 complete original water triangles, not a new sea height',()=>{
 const original=new T.PlaneGeometry(650000,650000,160,160);
 const p=original.getAttribute('position'),u=original.getAttribute('uv');
 const primitive=new Set<string>();
 for(let i=0;i<original.index!.count;i+=3){
  primitive.add([0,1,2].map(n=>{
   const j=original.index!.getX(i+n);return [p.getX(j),p.getY(j),p.getZ(j),u.getX(j),u.getY(j)].join(':');
  }).join('|'));
 }
 const mesh=bridgeSunReceiverGeometry(original);assert(mesh?.index);
 assert.equal(mesh.index.count,72);
 const q=mesh.getAttribute('position'),v=mesh.getAttribute('uv');
 for(let i=0;i<mesh.index.count;i+=3){
  const t=[0,1,2].map(n=>{
   const j=mesh.index!.getX(i+n);return [q.getX(j),q.getY(j),q.getZ(j),v.getX(j),v.getY(j)].join(':');
  }).join('|');
  assert(primitive.has(t));
 }
 original.setDrawRange(0,72);assert.equal(bridgeSunReceiverGeometry(original),undefined);original.dispose();mesh.dispose();
});
test('use the fixed sea as a nearby Chase pass, not distant cities, ground or high cruise',()=>{
 const v=visualBridgeAt(BRIDGE_LENGTH-1000);
 const p=new T.Vector3(v.x,180,v.z);assert(bridgeSunNear(p));
 assert(!bridgeSunNear(new T.Vector3(v.x,4000,v.z)));
 assert(!bridgeSunNear(new T.Vector3(v.x,-1,v.z)));
 assert(!bridgeSunNear(new T.Vector3(v.x+25000,180,v.z)));
 assert(!bridgeSunNear(new T.Vector3(NaN,180,v.z)));
});
test('foreign water bodies never get a partial shadow patch',()=>{
 const a='uniform float sourisWaterTie;\n#include <logdepthbuf_fragment>\n vec3 eye=cameraPosition-p;float dist=length(eye);\n if(shore>=0.){ }\n c+=vec3(.72,.61,.41)*glitter*(.32+.35*fade);\n c=mix(c,vec3(.49,.58,.56),foam);';
 const updated=bridgeSunWaterFragment(a);
 assert(updated?.includes('if(measuredBridgeLight<=0.)discard;'));
 assert.equal(bridgeSunWaterFragment(updated!),undefined);
 assert.equal(bridgeSunWaterFragment(a+a),undefined);
 assert.equal(bridgeSunWaterFragment('foreign'),undefined);
});
