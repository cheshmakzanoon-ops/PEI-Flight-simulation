import url from './sourced-cover-option.plan?url&no-inline';
import type { RoofLocalPlane } from './sourced-cover-composer.ts';
export type ActiveCoverOption = Readonly<{plane:RoofLocalPlane; shaders:readonly [string,string]}>;
const pin = '56accfcfb847bcd23506a329f19a6688e227ad8df880ee146c1d2ce88d716b0c';
const size = 505;

/** Loss of this request must never hold or invalidate the original windows. */
export async function readSourisCoverOption(signal:AbortSignal):Promise<ActiveCoverOption|undefined> {
  if(signal.aborted)return;
  const response=await fetch(url,{signal});
  if(!response.ok||signal.aborted)return;
  const content=await response.arrayBuffer();
  if(content.byteLength!==size||signal.aborted)return;
  const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',content)),n=>n.toString(16).padStart(2,'0')).join('');
  if(sum!==pin||signal.aborted)return;
  const o=JSON.parse(new TextDecoder().decode(content));
  if(o?.kind!=='souris-low-cover-v1'||o.owner!=='q130331/182'||o.visualPlane?.length!==5||
     !o.visualPlane.every(Number.isFinite)||o.expectedPrograms?.length!==2||
     o.expectedPrograms.some((s:unknown)=>typeof s!=='string'||!/^[a-f0-9]{64}$/.test(s)))return;
  return {plane:o.visualPlane,shaders:o.expectedPrograms};
}
