/** Detached candidate: one relative quarter-turn of the original artwork only.
 * Leave the separate surveyed ground/keeper transform and bottom seal in their original frame. */
import type {BufferGeometry,BufferAttribute} from 'three';
export function capeDatedWindowBearing(archived:BufferGeometry){
 if(archived.index||archived.groups.length!==8||archived.getAttribute('position').count!==2824*3)
  throw Error('Unexpected original Cape artwork');
 const g=archived.clone();
 for(const k of ['position','normal']){
  const a=g.getAttribute(k) as BufferAttribute;
  if(!(a?.array instanceof Float32Array)||a.itemSize!==3){g.dispose();throw Error('Unexpected Cape typed artwork');}
  const p=a.array;
  for(let j=0;j<p.length;j+=3){const x=p[j];p[j]=-p[j+2];p[j+2]=x;}
 }
 g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}
