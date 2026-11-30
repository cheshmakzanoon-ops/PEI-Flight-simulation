import type {BufferGeometry,Matrix4,Scene} from 'three';
import raw from './LOT-PLAN.json';
import {buildKensingtonLotBatch,type LotManifest} from './lot-batch.ts';
export type LotBatch=NonNullable<Awaited<ReturnType<typeof buildKensingtonLotBatch>>>;
export const prepLots=(g:BufferGeometry,model:Matrix4)=>buildKensingtonLotBatch(g,model,raw as unknown as LotManifest);
/** Swap before native scene traversal, restore all pointers even after a
 * failed draw. This is a matched single-frame lab probe, not a live lease. */
export function paintLots(scene:Scene,body:{geometry:BufferGeometry;parent:unknown},lots:LotBatch,paint:()=>void){
 const stock=body.geometry;
 if(body.parent!==scene||!lots.still()||lots.group.parent||lots.group.visible)throw Error('Changed stock owner before author view');
 try{
  scene.add(lots.group);
  if(body.geometry!==stock)throw Error('Foreign geometry change');
  body.geometry=lots.residual;lots.group.visible=true;paint();
 }finally{
  lots.group.visible=false;
  if(body.geometry===lots.residual)body.geometry=stock;
  if(scene.children.includes(lots.group))scene.remove(lots.group);
 }
}
