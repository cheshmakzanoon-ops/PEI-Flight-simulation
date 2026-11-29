import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {project} from '../src/sim/geo.ts';
import {mountVictoriaGroup} from '../src/render/victoria-canopy/mount.ts';
import {makeVictoriaCrown} from '../src/render/victoria-canopy/crown.ts';
import {CROWN_ECHO_CM,CROWN_SUPPORT_CM} from '../src/render/victoria-canopy/samples.generated.ts';
const origin=project(-63.488801871,46.214155380),eye={x:origin.x-130,y:52,z:origin.z+40};
const hash=(a:ArrayBufferView)=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
function world(){
 let tile:T.BufferGeometry|undefined=new T.BufferGeometry(),key='12-16',height=(x:number,z:number)=>2.009+.009*(x-origin.x)-.005*(z-origin.z),dry=3;
 const q={rollingCanopyOwner:()=>tile?{key,geometry:tile}:undefined,terrain:{},cover:{sample:()=>30,distance:()=>dry},visualGroundHeight:(x:number,z:number)=>height(x,z)};
 const s={stems:new Float32Array([origin.x+500,1.99,origin.z+500]),shapes:new Float32Array([12,9,0,0]),revision:4,total:1};
 let requests=0;
 return {q,s,roster:{ordinarySceneryCrownRoster:()=>s},factory:async()=>{requests++;return makeVictoriaCrown;},reads:()=>requests,
  owner:(g:T.BufferGeometry|undefined,k='12-16')=>{tile=g;key=k;},terrain:(f:(x:number,z:number)=>number)=>{height=f;},shore:(d:number)=>{dry=d;}};
}
test('222 author echo anchors, shared original alpha atlas and two explicitly bounded optical tiers',()=>{
 assert.equal(CROWN_SUPPORT_CM.length,2);assert.equal(CROWN_ECHO_CM.length,222);
 const lod=makeVictoriaCrown(()=>0),near=lod.levels[0].object as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,far=lod.levels[1].object as typeof near;
 assert.equal(lod.levels[1].distance,375);assert(lod.levels[2].object instanceof T.Group);assert.equal(lod.levels[2].object.children.length,0);
 const atlas=near.material.map as T.DataTexture;assert.equal(atlas,far.material.map);assert.equal(hash(atlas.image.data),'9dd953f40f3955d8325f01825477fba26e24cace7b8b00f11f592fa84ec6e102');
 assert.equal(atlas.image.width,128);assert.equal(atlas.image.height,128);assert.equal(atlas.generateMipmaps,true);
 const mask=Array.from(atlas.image.data).filter((_,i)=>i%4===3);assert(mask.includes(0)&&mask.includes(255));
 const V=(a:T.BufferAttribute|T.InterleavedBufferAttribute,i:number)=>new T.Vector3().fromBufferAttribute(a,i);
 for(const [m,h,k,at] of [[near,3774,666,.29],[far,624,160,.24]]as const){
  const g=m.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal');assert.equal(p.count,h*3);assert.equal(m.userData.barkVertexCount,k*3);assert.equal(m.material.alphaTest,at);assert(!m.material.transparent);assert(m.material.depthWrite&&m.material.depthTest);assert.deepEqual(Object.keys(g.attributes).sort(),['color','normal','position','uv']);
  for(const a of Object.values(g.attributes)){assert.equal(a.count,p.count);assert(Array.from(a.array).every(Number.isFinite));}
  for(let i=0;i<p.count;i+=3){const a=V(p,i),cr=V(p,i+1).sub(a).cross(V(p,i+2).sub(a));assert(cr.length()>.005);for(let j=0;j<3;j++){const q=V(p,i+j),N=V(n,i+j);assert(Math.abs(N.length()-1)<.00001&&N.dot(cr)>0);assert(Math.hypot(q.x,q.z)>4.28&&Math.hypot(q.x,q.z)<23.2);}}
 }
});
test('source ownership, ordinary landmark, actual current vegetation slot and land gate before add',async()=>{
 const f=world(),scene=new T.Scene(),fixed=new T.Group();scene.add(fixed);const task=mountVictoriaGroup(scene,f.q as never,f.roster as never,f.factory);
 task.update(eye,false);task.update({...eye,x:eye.x+3900},true);f.owner(undefined);task.update(eye,true);f.owner(new T.BufferGeometry(),'12-17');task.update(eye,true);assert.equal(f.reads(),0);
 f.owner(new T.BufferGeometry());f.s.stems[0]=origin.x+10;f.s.stems[2]=origin.z;f.s.revision++;task.update(eye,true);assert.equal(f.reads(),0);
 f.s.stems[0]=origin.x+500;f.s.revision++;const b=f.s.stems.slice();task.update(eye,true);await new Promise(r=>setTimeout(r,0));task.update(eye,true);
 assert.equal(f.reads(),1);const a=task.object;assert(a);assert.equal(a.parent,scene);assert.deepEqual(scene.children,[fixed,a]);assert.deepEqual(f.s.stems,b);
 task.update(eye,false);assert.equal(a.parent,null);assert.deepEqual(scene.children,[fixed]);task.update(eye,true);assert.equal(a.parent,scene);
 f.s.stems[0]=origin.x+16;f.s.revision++;task.update(eye,true);assert.equal(a.parent,null);f.s.stems[0]=origin.x+600;f.s.revision++;task.update(eye,true);assert.equal(a.parent,scene);
 f.owner(new T.BufferGeometry());f.terrain((x,z)=>Math.hypot(x-origin.x,z-origin.z)>2?NaN:2.009);task.update(eye,true);assert.equal(a.parent,null);
 f.owner(new T.BufferGeometry());f.terrain((x,z)=>2.009-.04*(x-origin.x)+.003*(z-origin.z));task.update(eye,true);assert.equal(a.parent,null);assert.equal(f.reads(),1);
});
test('known wet samples or unsupported floating datum fail back to the exact baseline',async()=>{
 for(const condition of ['wet','unknown-shore','site-height','loader']as const){
  const f=world(),s=new T.Scene(),fixed=new T.Group();s.add(fixed);const task=mountVictoriaGroup(s,f.q as never,f.roster as never,condition==='loader'?async()=>{throw Error('unavailable');}:f.factory);
  if(condition==='wet')f.shore(-1);if(condition==='unknown-shore')f.shore(NaN);if(condition==='site-height')f.terrain(()=>7.45);
  task.update(eye,true);await new Promise(r=>setTimeout(r,0));task.update(eye,true);assert.equal(task.state.mounted,false);assert.deepEqual(s.children,[fixed]);
 }
});
