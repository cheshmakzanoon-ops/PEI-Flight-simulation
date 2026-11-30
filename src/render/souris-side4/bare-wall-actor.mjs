/** CPU-only actual-archive adapter. Returns an unmounted one-draw actor. */
import {Matrix4,Mesh}from 'three';
import {PIN}from './signed-slot.mjs';
import {authorPartialWall}from '../../../tools/art/souris-ordinary-envelope-50/harbor-wall/src/partial-wall.ts';
const H=Object.freeze({
 position:'a6ebf6532bae6130b74131bf52b6030d60b3496349baeb77374b576597f5129c',
 normal:'806d0c723e6060ea59b0a20109e2f2f4dac688e6a4c921286dd6c1f83fa9e85f',
 color:'fe936355a4f06355f52804bfdec62da837a56584a4b6d1a77b26588c0b26f35e',
 sourisRoughness:'6a21edbcdbb15b9fe523cc9cc40ef25004320b42d3d68253dded7a67ec638864'
});
const view=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const ref=[1,0,0,0,0,1,0,0,0,0,1,0,...PIN.origin,1];
export async function prepareDetachedWall(old,world,sha){
 if(!(world instanceof Matrix4)||!world.elements.every((v,i)=>Math.fround(v)===ref[i]))return;
 const snapshot=world.clone();
 const q=await authorPartialWall(old);
 try{
  const result=await Promise.all(Object.entries(H).map(async([name,want])=>{
   const a=q.geometry.getAttribute(name);return a?.count===1482&&await sha(view(a.array))===want;
  }));
  if(!result.every(Boolean)||q.geometry.index||q.geometry.groups.length||q.material.transparent||
     q.material.opacity!==1||q.material.map||!q.material.depthWrite||!q.material.depthTest||
     await sha(view(q.complement.array))!==PIN.indexResidual||!world.equals(snapshot))throw Error('wrong canonical detached author');
  const mesh=new Mesh(q.geometry,q.material);
  mesh.name='Souris harbor-facing side 4 only';
  mesh.matrixAutoUpdate=false;mesh.matrix.multiplyMatrices(snapshot,q.tileFromArt);
  mesh.matrixWorldNeedsUpdate=true;mesh.visible=false;
  let closed=false;
  return {mesh,report:q.report,dispose(){if(closed)return;closed=true;mesh.removeFromParent();q.geometry.dispose();q.material.dispose();}};
 }catch(e){q.geometry.dispose();q.material.dispose();throw e;}
}
