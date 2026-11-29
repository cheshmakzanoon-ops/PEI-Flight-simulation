import {test} from 'node:test';import A from 'node:assert/strict';
import {readFileSync}from'node:fs';import {createHash}from'node:crypto';
import * as T from 'three';
import {shapes,proof} from '../tools/art/east-point-measured-roofs/rim/stock-owner.mjs';
import {eastRoofChoice,eastRimStockSearch}from'../src/app/east-roof-rim-option.ts';
import {eastRim49Pins}from'../src/render/east-roof-rim-geometry.ts';
import {installEastRoofs}from'../src/render/east-roof-standard.ts';
import {eastRoofRimWire as q}from'../src/render/east-roof-rim-wire.generated.ts';

test('normal Standard only; preserve explicit flat and URL-only historical choices',()=>{
 for(const s of ['','?departure=east-light','?departure=east-light&diagnostics','?scenery=standard','?departure=bridge'])A.equal(eastRoofChoice(s),'standard');
 const c='?departure=east-light&diagnostics';A.equal(eastRoofChoice(c+'&stockEastPointRoofs=1'),'original');A.equal(eastRimStockSearch(c+'&stockEastPointRoofs=1'),c);
 for(const s of ['?scenery=detail','?eastPointRimPreview=1','?eastPointWallPreview=1','?eastPointRimPreview=1&eastPointWallPreview=1','?qa','?stockEastPointRoofs','?stockEastPointRoofs=%31','?stockEastPointRoofs=1&stockEastPointRoofs=1','?diagnostics&diagnostics'])A.equal(eastRoofChoice(s),'other',s);
});
const names=['position','uv','normal','topFlag','color','facadeStyle']as const,sha=(a:ArrayBufferView)=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
function original(){const sc=new T.Scene(),g=new T.BufferGeometry();for(const k of names)g.setAttribute(k,shapes[k].clone());g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide}));m.position.fromArray(q.owner);sc.add(m);
 const w=readFileSync(new URL('../public/world/buildings/tiles.pack',import.meta.url)).subarray(3260377,3269450);return {sc,g,m,w:Uint8Array.from(w).buffer};}
test('the independently supported roof replaces only its own signed slot in all six live streams and roll back as one draw owner',async()=>{
 const {m,g,w}=original();A.equal(sha(new Uint8Array(w)),proof.wire);const mat=m.material;let disposed=0;const close=await installEastRoofs({mesh:m,wire:w,current:()=>true});A.ok(close);A.notEqual(m.geometry,g);A.equal(m.material,mat);A.equal(m.geometry.attributes.position.count-g.attributes.position.count,34*3);
 for(const k of names){const a=g.attributes[k],b=m.geometry.attributes[k],s=a.itemSize;a.array;A.equal(sha(a.array),q.lane[k].pin);A.equal(sha(b.array),eastRim49Pins[k]);A.equal(sha(a.array.subarray(0,3036*s)),sha(b.array.subarray(0,3036*s)));A.equal(sha(a.array.subarray(3084*s)),sha(b.array.subarray(3186*s)));}
 A.deepEqual(m.geometry.boundingSphere,g.boundingSphere);A.deepEqual(m.geometry.boundingBox,g.boundingBox);m.geometry.addEventListener('dispose',()=>disposed++);close();close();A.equal(m.geometry,g);A.equal(disposed,1);A.equal(m.userData.eastVillageMeasuredRoof49,undefined);
});
test('stale, marked/fitted, corrupt, relocated or unowned tile stays on original geometry',async()=>{
 for(const arm of ['wrong-wire','bad-peer','missing-parent','moved','expired','marked']){
  const {m,g,w}=original();if(arm==='wrong-wire')new Uint8Array(w)[4]^=2;
  if(arm==='bad-peer')g.attributes.position.setX(3,g.attributes.position.getX(3)+.01);if(arm==='missing-parent')m.removeFromParent();
  if(arm==='moved')m.position.x+=.01;if(arm==='marked')g.setAttribute('townWallFit',shapes.townWallFit.clone());
  let live=true;const pending=installEastRoofs({mesh:m,wire:w,current:()=>live});if(arm==='expired')live=false;
  A.equal(await pending,undefined,arm);A.equal(m.geometry,g);A.equal(m.userData.eastVillageMeasuredRoof49,undefined);
 }
});
