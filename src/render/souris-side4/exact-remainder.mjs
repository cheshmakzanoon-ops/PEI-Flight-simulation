/** Detached CPU preparation. No renderer, scene, or active art mounting. */
import {BufferAttribute,BufferGeometry}from 'three';
import {PIN,verifyNative}from './signed-slot.mjs';
export async function prepareExactSide4Remainder(old,hash){
 if(!(old instanceof BufferGeometry)||old.groups.length||old.drawRange.start!==0||
    old.drawRange.count!==Infinity||old.indirect||Object.keys(old.morphAttributes).length)return;
 const index=old.index,p=old.getAttribute('position'),t=old.getAttribute('topFlag');
 if(![index,p,t].every(x=>x instanceof BufferAttribute&&!x.normalized)||
    index.itemSize!==1||p.itemSize!==3||t.itemSize!==1)return;
 const words=[index,p,t],storage=words.map(x=>({array:x.array,version:x.version,copy:x.array.slice()}));
 const guard=()=>old.index===index&&old.getAttribute('position')===p&&old.getAttribute('topFlag')===t&&
  words.every((x,i)=>x.array===storage[i].array&&x.version===storage[i].version);
 const content=()=>guard()&&words.every((x,i)=>x.array.every((v,j)=>Object.is(v,storage[i].copy[j])));
 const [e,position,top]=storage.map(x=>x.copy);
 if(!await verifyNative({index:e,position,top},hash)||!content())return;
 const [lo,hi]=PIN.originalSpan,out=new Uint16Array(e.length-hi+lo);
 out.set(e.subarray(0,lo));out.set(e.subarray(hi),lo);
 if(await hash(out)!==PIN.indexResidual||!content())return;
 const g=new BufferGeometry();
 for(const [k,a]of Object.entries(old.attributes))g.setAttribute(k,a);
 const owned=new BufferAttribute(out,1);g.setIndex(owned);
 g.boundingBox=old.boundingBox;g.boundingSphere=old.boundingSphere;
 let dead=false;
 return {geometry:g,still:()=>!dead&&guard()&&g.index===owned,
  dispose(){if(dead)return;dead=true;
   // r187 cleanup must not hand shared old buffers to the alternate disposer.
   for(const k of Object.keys(g.attributes))g.deleteAttribute(k);g.dispose();
  }};
}
