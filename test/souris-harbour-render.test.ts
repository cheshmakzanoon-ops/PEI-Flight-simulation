import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Mesh,PerspectiveCamera,Scene,ShaderMaterial} from 'three';
import type {WebGLRenderer} from 'three';
import {submitHarbourFrame} from '../src/render/souris-harbour/submission.ts';
import {BLOCK} from '../src/render/souris-harbour/pins.ts';

const fn=(a:Buffer)=>createHash('sha256').update(a).digest('hex');
test('Souris art uses the signed compressed geometry packet without altered suffix banks',()=>{
 const zip=readFileSync(new URL('../src/render/souris-harbour/facades.bin.gz',import.meta.url));
 assert.equal(zip.byteLength,48893);
 const raw=gunzipSync(zip);
 assert.equal(raw.byteLength,540930);
 assert.equal(fn(raw),BLOCK.walls.bankSHA);
 for(const b of Object.values(BLOCK.walls.banks)){
  assert.equal(fn(raw.subarray(b.byteOffset,b.byteOffset+b.bytes)),b.sha);
 }
});
function rig(){
 const old=new BufferGeometry(),geometry=new BufferGeometry(),donor=new ShaderMaterial(),material=new ShaderMaterial();
 const mesh=new Mesh(old,donor),other=new Mesh(old,donor),scene=new Scene(),camera=new PerspectiveCamera();
 scene.add(mesh,other);
 type Args=Parameters<WebGLRenderer['renderBufferDirect']>;
 const log:{nativeThis:boolean;args:Args}[]=[];
 const renderer={renderBufferDirect(...args:Args){log.push({nativeThis:this===renderer,args});}} as unknown as WebGLRenderer;
 return {mesh,other,scene,camera,old,geometry,donor,material,renderer,log,call:renderer.renderBufferDirect};
}
test('Souris direct submission leaves stock material available to sorting and touches only the signed draw',()=>{
 const h=rig();let frames=0;
 assert.ok(submitHarbourFrame(h,()=>true,()=>{
  frames++;assert.equal(h.mesh.material,h.donor);assert.equal(h.mesh.geometry,h.geometry);
  h.renderer.renderBufferDirect(h.camera,h.scene,h.old,h.donor,h.other,null);
  h.renderer.renderBufferDirect(h.camera,h.scene,h.mesh.geometry,h.mesh.material,h.mesh,null);
 }));
 assert.equal(frames,1);assert.equal(h.mesh.geometry,h.old);assert.equal(h.renderer.renderBufferDirect,h.call);
 assert.deepEqual(h.log.map(q=>[q.nativeThis,q.args[2]===h.geometry,q.args[3]===h.material]),[[true,false,false],[true,true,true]]);
});
test('Souris late admission failure and other camera remain stock without another scene render',()=>{
 const h=rig();let frames=0;
 assert.equal(submitHarbourFrame(h,()=>false,()=>{
  frames++;
  h.renderer.renderBufferDirect(h.camera,h.scene,h.mesh.geometry,h.mesh.material,h.mesh,null);
 }),false);
 assert.equal(frames,1);assert.equal(h.log.length,1);
 assert.equal(h.log[0].args[2],h.old);assert.equal(h.log[0].args[3],h.donor);
 assert.equal(submitHarbourFrame(h,()=>true,()=>{
  h.renderer.renderBufferDirect(new PerspectiveCamera(),h.scene,h.mesh.geometry,h.donor,h.mesh,null);
 }),false);
 assert.equal(h.log[1].args[2],h.old);
});
test('Souris renderer failure unwinds owned geometry and render method without replaying the frame',()=>{
 const h=rig();let frames=0;
 assert.throws(()=>submitHarbourFrame(h,()=>true,()=>{frames++;throw Error('draw');}),/draw/);
 assert.equal(frames,1);assert.equal(h.mesh.geometry,h.old);assert.equal(h.renderer.renderBufferDirect,h.call);
});
