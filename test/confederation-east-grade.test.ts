import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {bridgeAt,visualBridgeAt,BRIDGE_LENGTH as L,BRIDGE_SUPPORTS} from '../src/sim/confederation.ts';
import {easternBridgeVisualElevation,EAST_VISUAL_GRADE as bound,matchesEastBridgeRegistration} from '../src/sim/bridge-east-profile.ts';
import {bridgePaintRevision} from '../src/render/bridge-paint-revisions.ts';
import {eastShaftSeat} from '../src/render/bridge-east-shaft-seat.ts';
import {addConfederationBridge} from '../src/render/confederation.ts';

type Cell=readonly [number,number,number,number];
const r=(ratio:number)=>{ratio=Math.min(1,Math.max(0,ratio));return ratio*ratio*(3-2*ratio);};
function previousEast(s:number){
 const approach=9+31*r(-s/630),p1=BRIDGE_SUPPORTS.find(p=>p.id==='P1')!.station-L,ext=p1+168;
 return s>=ext?approach:approach+(40.8-approach)*r((ext-s)/168);
}
const q=(v:number[],p:number)=>{const s=v.slice().sort((a,b)=>a-b),u=(s.length-1)*p;return s[Math.floor(u)]*(1-u%1)+s[Math.ceil(u)]*(u%1);};
test('visual profile is strictly isolated from original game heights, geometry plan and land endpoint',()=>{
 let last=Infinity;for(let i=-2230;i<=0;i+=.25){const ref=bridgeAt(L+i),mesh=visualBridgeAt(L+i);
  assert.ok(Math.abs(ref.y-previousEast(i))<2e-12);assert.deepEqual([ref.x,ref.z,ref.dx,ref.dz],[mesh.x,mesh.z,mesh.dx,mesh.dz]);
  if(i<=bound.westNative||i>=bound.eastNative)assert.equal(ref.y,mesh.y);
  assert.ok(mesh.y<=last+1e-10&&last-mesh.y<.019||last===Infinity);last=mesh.y;
 }
 assert.equal(bridgeAt(L).y,9);assert.equal(visualBridgeAt(L).y,9);
 assert.equal(bridgeAt(L-579).y>visualBridgeAt(L-579).y+15,true);
 assert.equal(matchesEastBridgeRegistration([],[],L),false);assert.equal(easternBridgeVisualElevation(NaN,12),12);
});
test('fixed 2020 source profile passes independent 50m windows and unused spatial gaps without a shore regression',()=>{
 const raw=JSON.parse(gunzipSync(readFileSync(new URL('../tools/qa/confederation-east-grade/observed-centres.json.gz',import.meta.url))).toString()) as {fit:Cell[];spatial:Cell[];buffer:Cell[]};
 const train=new Set(raw.fit.map(c=>c[0])),hold=new Set(raw.spatial.map(c=>c[0]));assert.equal(raw.fit.length,528);assert.equal(raw.spatial.length,377);assert.equal(raw.buffer.length,174);
 assert.ok(raw.spatial.every(c=>!train.has(c[0]))&&raw.buffer.every(c=>!train.has(c[0])&&!hold.has(c[0])));
 for(const [cells,expected]of [[raw.spatial,252],[raw.buffer,111]] as const){
  const core=cells.filter(c=>c[0]>=-1700&&c[0]<=-300),near=cells.filter(c=>c[0]>=-400&&c[0]<=-80);assert.equal(core.length,expected);
  assert.ok(q(core.map(([r,z])=>Math.abs(visualBridgeAt(L+r).y-z)),.9)<.12&&q(core.map(([r,z])=>Math.abs(bridgeAt(L+r).y-z)),.9)>14);
  for(const [r,z,n,scatter]of near){assert.ok(Math.abs(visualBridgeAt(L+r).y-z)-Math.abs(bridgeAt(L+r).y-z)<=.15);assert.ok(n>=12&&scatter<=.15);}
 }
});
test('only two exact complete old/measured painted ensembles are accepted; mixed or mutated owners keep prior appearance',()=>{
 const old=addConfederationBridge(new T.Scene(),'legacy'),actual=addConfederationBridge(new T.Scene());
 assert.equal(bridgePaintRevision(old.children),'legacy');assert.equal(bridgePaintRevision(actual.children),'measured');
 const mixed=actual.children.slice();mixed[4]=old.children[4];assert.equal(bridgePaintRevision(mixed),undefined);
 const mesh=actual.children[0] as T.Mesh;const uv=mesh.geometry.getAttribute('uv'),value=uv.getY(0);uv.setY(0,value+.001);assert.equal(bridgePaintRevision(actual.children),undefined);uv.setY(0,value);
 const n=mesh.geometry.getAttribute('normal'),before=n.getX(0);n.setX(0,NaN);assert.equal(bridgePaintRevision(actual.children),undefined);n.setX(0,before);
 const original=mesh.geometry.getAttribute('position')as T.BufferAttribute;mesh.geometry.setAttribute('position',new T.BufferAttribute(new Uint32Array(original.array.buffer,original.array.byteOffset,original.array.length),3));assert.equal(bridgePaintRevision(actual.children),undefined);mesh.geometry.setAttribute('position',original);
 mesh.geometry.setDrawRange(0,3);assert.equal(bridgePaintRevision(actual.children),undefined);mesh.geometry.setDrawRange(0,Infinity);
 assert.equal(bridgePaintRevision(actual.children),'measured');assert.equal((mesh.material as T.Material).customProgramCacheKey(),'pei-bridge-asphalt-v1:continuous-paint-v1');
});
test('unknown or incomplete visual cap overlap cannot authorize an east shaft extension',()=>{
 const empty=new T.BufferGeometry(),flat=new T.BoxGeometry(),m=new T.Matrix4();
 assert.equal(eastShaftSeat(empty,flat,flat,m,20,3.6),undefined);
 assert.equal(eastShaftSeat(flat,empty,flat,m,20,3.6),undefined);
});
