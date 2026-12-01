import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readNorthStreetPack} from '../src/render/queens-north-street/streetpack-intake.ts';
import {NORTH_STREET as A} from '../src/render/queens-north-street/signed-plan.generated.ts';
import {exactBackedMouths} from '../src/render/queens-north-street/mouth-contract.ts';

test('the northern Charlottetown surface is (only) 21 signed backed opaque panes and their returns',async()=>{
 const URL0=new URL('https://world.invalid/weatherboard.streetpack'),q=new AbortController();
 const data=readFileSync('src/render/queens-north-street/weatherboard.streetpack');
 const res=(d,status)=>{const r=new Response(d,{status});Object.defineProperty(r,'url',{value:URL0.href});return r;};
 const a=await readNorthStreetPack(URL0,A.pack,q.signal,URL0.origin,async()=>res(data,200));
 assert(a);assert.equal(a.position.count,630);
 assert(exactBackedMouths(a,A.proof,A.faces));assert.equal(A.proof.length,21);
 assert(!exactBackedMouths(a,[{...A.proof[0],depth:A.proof[0].depth+.015},...A.proof.slice(1)],A.faces));
 assert.equal(await readNorthStreetPack(URL0,A.pack,q.signal,URL0.origin,async()=>res(null,404)),undefined);
 const corrupt=Buffer.from(data);corrupt[19]^=41;
 assert.equal(await readNorthStreetPack(URL0,A.pack,q.signal,URL0.origin,async()=>res(corrupt,200)),undefined);
});
