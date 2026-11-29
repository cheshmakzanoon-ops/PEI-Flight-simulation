import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {namedOldControlParity,EXACT_UNCHANGED_CONTROLS} from './named-controls.ts';
import {ARMS} from './arms.ts';
const old=Uint8Array.of(74,6,13,255);
const fx=()=>ARMS.map((tag,i)=>({tag,raw:tag==='old'||EXACT_UNCHANGED_CONTROLS.includes(tag)?old.slice():Uint8Array.of(i,99,150,255)}));
test('only exactly the four named unchanged controls, not landA, equal literal old',()=>{
 const a=fx();assert(namedOldControlParity(a));
 assert.equal(a[5].tag,'clearB');assert.equal(a[6].tag,'landA');
 assert.notDeepEqual(a[6].raw,a[0].raw);
 for(const tag of EXACT_UNCHANGED_CONTROLS){
  const b=fx();b.find(x=>x.tag===tag).raw[1]^=1;
  assert(!namedOldControlParity(b));
 }
});
test('malformed, duplicate, missing or reordered old arms never pass',()=>{
 const a=fx();a[4]=a[5];assert(!namedOldControlParity(a));
 const b=fx();[b[5],b[6]]=[b[6],b[5]];assert(!namedOldControlParity(b));
 assert(!namedOldControlParity(fx().slice(0,-1)));
});
test('the immutable native partial files pass named parity, not a native optical score',{skip:!process.env.PEI_ORIGINAL_HOLD},()=>{
 const d=process.env.PEI_ORIGINAL_HOLD+'/';
 const named=ARMS.map(tag=>({tag,raw:readFileSync(d+'0-'+tag+'.rgba')}));
 assert(namedOldControlParity(named));
 assert.notDeepEqual(named[6].raw,named[0].raw);
});
