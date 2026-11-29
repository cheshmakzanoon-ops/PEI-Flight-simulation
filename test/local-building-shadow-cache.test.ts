import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {BuildingShadows} from '../src/render/local-building-shadows.ts';

function fixture() {
 const color=new THREE.Color(0,.1,.2);
 let paints=0;
 const renderer={
  capabilities:{maxTextureSize:4096},autoClear:false,info:{render:{calls:1,triangles:12}},
  getRenderTarget:()=>null,setRenderTarget:()=>{},getClearAlpha:()=>1,
  getClearColor:(c:THREE.Color)=>c.copy(color),setClearColor:()=>{},
  render:()=>{paints++;},
 } as unknown as THREE.WebGLRenderer;
 const shadows=new BuildingShadows(renderer,new THREE.Vector3(-.60,.74,-.31));
 const geometry=new THREE.BoxGeometry(20,10,15);
 const mesh=new THREE.Mesh(geometry);
 const eye=new THREE.Vector3(0,30,0);
 const paint=(force=true)=>{
  if(force)shadows.leaseOwnerChanged();
  shadows.render(eye,0,(_x,_z,_r,kept)=>{kept.push(mesh);});
  return {updates:paints,on:shadows.state.active};
 };
 return {geometry,mesh,paint};
}

test('only caster position and facade buffer identities/versions invalidate a stationary cached shadow',t=>{
 let now=1000;
 t.mock.method(performance,'now',()=>now);
 const {geometry,paint}=fixture();
 assert.deepEqual(paint(),{updates:1,on:true});
 assert.deepEqual(paint(),{updates:1,on:true});

 // Position vertex update within the ordinary throttle must not keep the old depth map active.
 const p=geometry.getAttribute('position');
 p.setX(0,p.getX(0)*.5);p.needsUpdate=true;
 assert.deepEqual(paint(false),{updates:1,on:false});
 now+=155;
 assert.deepEqual(paint(false),{updates:2,on:true});

 // Rebaked objects keep the old mesh/index/range; replacing either actual shader input still refreshes.
 geometry.setAttribute('position',p.clone());
 assert.deepEqual(paint(),{updates:3,on:true});
 const facade=new THREE.Uint8BufferAttribute(new Uint8Array(p.count),1);
 geometry.setAttribute('facadeStyle',facade);
 assert.deepEqual(paint(),{updates:4,on:true});
 facade.setX(0,6);facade.needsUpdate=true;
 assert.deepEqual(paint(),{updates:5,on:true});
 geometry.deleteAttribute('facadeStyle');
 assert.deepEqual(paint(),{updates:6,on:true});

 // The unbound normal and texture-coordinate attributes aren't inputs to this depth shader.
 geometry.getAttribute('normal').needsUpdate=true;
 geometry.setAttribute('uv',geometry.getAttribute('uv').clone());
 assert.deepEqual(paint(),{updates:6,on:true});
});

test('a stationary live interleaved position or facade stream follows its underlying buffer version',()=>{
 const {geometry,paint}=fixture();
 assert.deepEqual(paint(),{updates:1,on:true});
 const n=geometry.getAttribute('position').count;
 const data=new THREE.InterleavedBuffer(new Float32Array(n*4),4);
 const position=new THREE.InterleavedBufferAttribute(data,3,0);
 const facade=new THREE.InterleavedBufferAttribute(data,1,3);
 geometry.setAttribute('position',position);geometry.setAttribute('facadeStyle',facade);
 assert.deepEqual(paint(),{updates:2,on:true});
 facade.setX(0,6);data.needsUpdate=true;
 assert.deepEqual(paint(),{updates:3,on:true});
 assert.deepEqual(paint(),{updates:3,on:true});

 // In r187 a wrapper may now point at a different uploaded interleave,
 // even without changing the wrapper or numerical version.
 const rebound=new THREE.InterleavedBuffer(new Float32Array(n*4),4);
 rebound.needsUpdate=true;
 assert.equal(rebound.version,data.version);
 facade.data=rebound;
 assert.deepEqual(paint(),{updates:4,on:true});
 assert.deepEqual(paint(),{updates:4,on:true});
});
