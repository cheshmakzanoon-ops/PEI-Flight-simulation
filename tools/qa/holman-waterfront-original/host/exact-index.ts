import * as T from 'three';
import {HOLMAN as H} from './pinned.ts';
const cuts=[H.knownRemovals.station,...Object.values(H.knownRemovals.wharf)].sort(([a],[b])=>a-b);
export const oldIndexCount=H.vertices-cuts.reduce((sum,[a,b])=>sum+b-a,0);
export function compatibleOriginalE(e:T.BufferAttribute|null){
 if(!e||e.itemSize!==1||e.normalized||!(e.array instanceof Uint32Array)||e.count!==oldIndexCount)return false;
 let j=0,c=0;
 for(let i=0;i<H.vertices;){
  const s=cuts[c];
  if(s&&i===s[0]){i=s[1];c++;continue;}
  if(e.array[j++]!==i++)return false;
 }
 return j===oldIndexCount&&c===cuts.length;
}
