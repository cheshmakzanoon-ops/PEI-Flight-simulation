import {readFileSync as read}from'node:fs';
import {BufferGeometry,BufferAttribute,Matrix4}from'three';
import {buildPortFacadeBatch,STOCK_LANES,OLD_MATRIX}from'./batch.ts';
import assert from'node:assert/strict';
export function payload(dir=process.env.EXACT_ATLAS_LANES){
 const g=new BufferGeometry();
 for(const [name,size]of STOCK_LANES){
  const b=Uint8Array.from(read(dir+'/old.'+name));
  const array=name==='facadeStyle'?b:new Float32Array(b.buffer);
  g.setAttribute(name,new BufferAttribute(array,size));
 }
 return g;
}
export const matrix=()=>new Matrix4().fromArray(OLD_MATRIX);
export const plan=()=>read(new URL('./OWNER-PACKET.json',import.meta.url),'utf8');
export async function create(){
 const g=payload(),m=matrix(),art=await buildPortFacadeBatch(g,m,plan());
 assert(art,'exact fixture material/physical spans not accepted');return {g,m,art};
}
