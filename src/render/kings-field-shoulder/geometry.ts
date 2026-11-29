/** Only the 26-14 authored nine-cell receiver. The shader, world object, original material and texture inputs are never cloned or replaced. */
import * as THREE from 'three';
import {readFieldWire} from './wire.ts';
import {PINS} from './pins.ts';
export type FieldWire=NonNullable<Awaited<ReturnType<typeof readFieldWire>>>;
const PIN={
 stockP:'ff45014a87cf52b2f6d2575cd52156006b526ce3af88a3df8676672f063b0650',
 uv:'3c00666dd06b7b604b9b0d59dd28763b254ad589682890c781a8828eb8c81cde',
 normal:'25c0b802f5de393db35a237c1df4fa7cb66db176d9d923248c40c231bd906f11',index:'33871cac1ee31a2c5e4cb22b35de67f6cf10e53758d3c0784b83790caee5fffa',
 measuredP:'4f7fa33b3d0bf33b1d9c0ec727e9bf2b488784104bbf75ed1ec983a91c40a27d',
 measuredUV:'040e82fcebff14d6c748b0c40a93d718590273c9c207bc6042837e6bd1d47910',measuredNormal:'d056f5bdfacfb4cfa9c16dc5086238a4fd394342d4b9b0ce3471870a22b50280',
 measuredIndex:'9831784e518fbf62e5f13006366f7f781726d432b32cf4a9033d76e49de6a319'
} as const;
export const firstSeam='112:112,56,56,56' as const;
const hash=async(a:ArrayBufferView)=>{const c=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',c.slice().buffer)),v=>v.toString(16).padStart(2,'0')).join('');};
const sameOrigin=(v:THREE.Vector3)=>v.x===PINS.stockOrigin[0]&&v.y===0&&v.z===PINS.stockOrigin[2];
const columns=['position','normal','uv'] as const;
const bitArray=(a:Float32Array)=>new Uint32Array(a.buffer,a.byteOffset,a.length);
function regularShape(g:THREE.BufferGeometry){
 return !g.groups.length&&!Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).sort().join(',')==='normal,position,uv'&&g.drawRange.start===0&&g.drawRange.count===Infinity;
}
function admittedArrays(g:THREE.BufferGeometry){
 if(!regularShape(g)||!g.index||g.index.count!==75264||g.index.itemSize!==1||g.index.normalized||!(g.index.array instanceof Uint16Array))return;
 for(const k of columns){const a=g.getAttribute(k);if(!(a instanceof THREE.BufferAttribute)||!(a.array instanceof Float32Array)||a.itemSize!==(k==='uv'?2:3)||a.count!==12769||a.normalized||a.usage!==THREE.StaticDrawUsage)return;}
 return {position:g.attributes.position as (THREE.BufferAttribute & {array:Float32Array}),normal:g.attributes.normal as (THREE.BufferAttribute & {array:Float32Array}),uv:g.attributes.uv as (THREE.BufferAttribute & {array:Float32Array}),index:g.index as (THREE.BufferAttribute & {array:Uint16Array})};
}
/** Expensive authentication is once per staged holder; callers must still retain actual owner+seam+attribute/ref lifetimes. */
export async function materializeFieldShape(mesh:THREE.Mesh,wire:FieldWire,seam:string){
 if(THREE.REVISION!=='187'||seam!==firstSeam||!sameOrigin(mesh.position)||!mesh.matrixWorld.equals(new THREE.Matrix4().makeTranslation(...PINS.stockOrigin))||!mesh.visible||mesh.layers.mask!==1||mesh.userData.subdiv!==112||mesh.userData.localGrade||mesh.userData.coastalSurvey||mesh.userData.coastalRefinement||!mesh.matrixAutoUpdate)return;
 const old=mesh.geometry,src=admittedArrays(old);if(!src||!globalThis.crypto?.subtle)return;
 const oldPins=await Promise.all([hash(src.position.array),hash(src.normal.array),hash(src.uv.array),hash(src.index.array)]);
 if(oldPins[0]!==PIN.stockP||oldPins[1]!==PIN.normal||oldPins[2]!==PIN.uv||oldPins[3]!==PIN.index||mesh.geometry!==old)return;
 const g=new THREE.BufferGeometry();
 try{
  const {p,normal,uv,rim,faces,rows}=wire,ofs=new Uint16Array(rim.length);let next=src.position.count;
  const shared=new Set<number>();
  for(let i=0;i<ofs.length;i++){if(rim[i]<0)ofs[i]=next++;else{if(shared.has(rim[i]))throw Error('Duplicate rim');shared.add(rim[i]);ofs[i]=rim[i];}}
  if(shared.size!==16||next!==15542)throw Error('Signed rim size');
  const supplied={position:p,normal,uv};
  for(const k of columns){const old=src[k],d=supplied[k],raw=new Float32Array(next*old.itemSize),R=bitArray(raw),S=bitArray(d);R.set(bitArray(old.array));
   for(let i=0;i<ofs.length;i++){const start=i*old.itemSize,to=ofs[i]*old.itemSize;
    for(let j=0;j<old.itemSize;j++){if(rim[i]<0)R[to+j]=S[start+j];else if(R[to+j]!==S[start+j])throw Error('Exterior edge changes');}}
   g.setAttribute(k,new THREE.BufferAttribute(raw,old.itemSize));
  }
  const out=new Uint16Array(91890),oldIndex=src.index.array,starts=Array.from({length:9},(_,i)=>rows[4*i+1]*112+rows[4*i]);let nextTarget=0,ix=0;
  for(let c=0;c<12544;c++){const start=6*c;
   if(c!==starts[nextTarget]){out.set(oldIndex.subarray(start,start+6),ix);ix+=6;continue;}
   const x=c%112,z=Math.floor(c/112),p=z*113+x,oldFaces=[p,p+113,p+1,p+113,p+114,p+1];
   if(!oldFaces.every((v,k)=>v===oldIndex[start+k]))throw Error('Original parent triangle');
   const a=rows[4*nextTarget+2]*3,b=a+rows[4*nextTarget+3]*3;
   for(let i=a;i<b;i++)out[ix++]=ofs[faces[i]];
   nextTarget++;
  }
  if(nextTarget!==9||ix!==out.length)throw Error('Parent range');
  g.setIndex(new THREE.BufferAttribute(out,1));g.computeBoundingBox();
  const oldBox=old.boundingBox??new THREE.Box3().setFromBufferAttribute(src.position);
  if(!g.boundingBox?.equals(oldBox)||!old.boundingSphere)throw Error('Changed culling bounds');
  const v=new THREE.Vector3(),a=g.getAttribute('position');
  for(let k=12769;k<a.count;k++)if(!old.boundingSphere.containsPoint(v.fromBufferAttribute(a,k)))throw Error('Invalid culling sphere');
  g.boundingSphere=old.boundingSphere.clone();
  const sealed=await Promise.all([hash(a.array),hash(g.attributes.normal.array),hash(g.attributes.uv.array),hash(g.index!.array)]);
  if(sealed[0]!==PIN.measuredP||sealed[1]!==PIN.measuredNormal||sealed[2]!==PIN.measuredUV||sealed[3]!==PIN.measuredIndex||mesh.geometry!==old)throw Error('Wrong assembled owner');
  return {geometry:g,old,oldAttributes:src,firstSeam};
 }catch{g.dispose();return;}
}
