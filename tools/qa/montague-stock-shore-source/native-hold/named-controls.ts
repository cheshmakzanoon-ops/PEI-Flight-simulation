/** Source-only correction. No native operation or launch authority here. */
import {ARMS,type Arm} from './arms.ts';
const eq=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.from(a).every((v,i)=>v===b[i]);
export const EXACT_UNCHANGED_CONTROLS=['neutral','clearA','clearB','restore'] as const;
type ArmRaw=Readonly<{tag:Arm;raw:Uint8Array}>;
export function namedOldControlParity(slot:readonly ArmRaw[]){
 if(slot.length!==ARMS.length||!ARMS.every((tag,i)=>slot[i]?.tag===tag))return false;
 const raw=(tag:Arm)=>slot.find(a=>a.tag===tag)?.raw;
 const original=raw('old');
 return !!original&&EXACT_UNCHANGED_CONTROLS.every(tag=>{
  const other=raw(tag);
  return !!other&&eq(original,other);
 });
}
