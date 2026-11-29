import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import * as T from 'three';
import {addConfederationBridge} from '../src/render/confederation.ts';
import {addBridgeAsphalt} from '../src/render/bridge-asphalt.ts';
import {attachBridgeDeckPaint,BRIDGE_MARKING_DIMS} from '../src/render/bridge-deck-paint.ts';
const oldPins=[
 "f04b03f347bed5b9cc1585b657cef1f25c8d18710a2f1a33708f612eee63e4df",
 "f018fc593dc72e4202d6b6669c6dfe6e2d0cf48bc4e1c451690b4ea743154d78",
 "8baad1548113f822c8087311fc16c2effd0463cd8921f915b16898073c2c1897",
 "aaec2d3443c97e4af98bb90a3e771adf5cf8f66983b2d241b9fa2424b590ab0f",
 "8abe72a7161c307ca3b1bed8a57164fa5a77c196de862fa37365b756f63735a4",
 "c791fce0bd5c22595ec66516ec86b85e2affb15ba7b7543a12848126abb48c47",
 "20c34c78221b1d7e370640c896b2e267a175341b102717a94ff9d10dd2660ce6",
 "ca0ac1eba5d5d51ffc8d4feb7710a4a81edbeb0c49cba43d86e281d11e221d99"
];
function digest(m:T.Mesh){
 const h=createHash('sha256');const add=(a:T.BufferAttribute|T.InterleavedBufferAttribute,n:string)=>{h.update(n);h.update(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));};
 for(const k of Object.keys(m.geometry.attributes).sort())add(m.geometry.getAttribute(k),k);
 if(m.geometry.index)add(m.geometry.index,'index');if(m instanceof T.InstancedMesh)add(m.instanceMatrix,'instanceMatrix');return h.digest('hex');
}
test('Q544 legacy-grade ribbon, retired dash and all eight original bridge buffers remain replayable',()=>{
 const b=addConfederationBridge(new T.Scene(),'legacy'),m=b.children.map(o=>o as T.Mesh);
 assert.deepEqual(m.map(digest),oldPins);assert.equal(m.length,8);assert.deepEqual(m.map(a=>a.visible),[true,true,true,false,true,true,true,true]);
 assert.equal(m[0].geometry.getAttribute('position').count,3924);assert.equal(m[3].geometry.getAttribute('position').count,4080);
 assert.equal((m[0].material as T.Material).customProgramCacheKey(),'pei-bridge-asphalt-v1:continuous-paint-v1');
 assert.equal(BRIDGE_MARKING_DIMS.laneM,3.75);assert.equal(BRIDGE_MARKING_DIMS.centreWidthM,.13);assert.equal(BRIDGE_MARKING_DIMS.centreGapM,.09);assert.equal(BRIDGE_MARKING_DIMS.edgeWidthM,.14);
});
function fixture(){
 const g=new T.Group(),geom=new T.PlaneGeometry(3.75,11);const m=new T.MeshStandardMaterial(),outline=new T.Mesh(geom.clone(),new T.MeshStandardMaterial()),asph=new T.Mesh(geom,m);g.add(asph,outline);addBridgeAsphalt(m);return {g,geom,m,asph,outline};
}
test('incompatible material callback, revision, parent or metric layout retain earlier draw',()=>{
 for(const reason of ['upstream','shader','rev','metric','parent']as const){
  const {m,asph,outline}=fixture();if(reason==='upstream')m.customProgramCacheKey=()=>'different road';if(reason==='shader')m.onBeforeCompile=()=>{};
  if(reason==='metric')asph.geometry.deleteAttribute('uv');if(reason==='parent')outline.removeFromParent();
  const before=m.onBeforeCompile;assert.equal(attachBridgeDeckPaint(asph,outline,reason==='rev'?'188':'187'),false);assert(outline.visible);assert.equal(m.onBeforeCompile,before);
 }
});
test('registered standard shader receives additive optics after original surface with no alpha/discard change',()=>{
 const b=addConfederationBridge(new T.Scene()),m=(b.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material;const s={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 m.onBeforeCompile(s as never,undefined as never);assert(s.vertexShader.includes('deckMetric=uv;'));assert(s.fragmentShader.includes('float daNoise(vec2 p)'));assert(s.fragmentShader.includes('float bridgePaintCDF'));
 assert(s.fragmentShader.indexOf('diffuseColor.rgb*=shade')<s.fragmentShader.indexOf('float bridgePaintY=0.'));assert.equal(m.transparent,false);assert.equal(m.depthWrite,true);assert.equal(m.alphaTest,0);
});
