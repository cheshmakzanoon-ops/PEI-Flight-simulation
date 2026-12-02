import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {authored,signature,sealedTexture} from '../src/render/maple-lane/ground-light/sealed-ground-light-data.ts';
import {readPackedMapleContact} from '../src/render/maple-lane/ground-light/packed-contact.ts';
import {PLAN}from'../src/render/maple-lane/ground-light/ground-contract.ts';
const sha=(x:string|Uint8Array)=>createHash('sha256').update(x).digest('hex');
test('dry ground uses one additional fragment sampler, with a literal zero branch and no comparison controls',()=>{
 assert.equal(authored.fragment.split('uniform highp sampler2D mapleContactRG').length,2);
 assert.equal(authored.fragment.split('textureLod(mapleContactRG').length,2);
 assert.match(authored.fragment,/else\{\s*col\*=\.90\+\.31\*light;/);
 assert.doesNotMatch(authored.vertex+authored.fragment,/__pei|GroundOptical|0\.0470588235|0\.9411764706/);
 assert.match(signature.vertex.sha,/^[a-f0-9]{64}$/);
 assert.match(signature.fragment.sha,/^[a-f0-9]{64}$/);
});
test('ground packet validates both wire and decoded content; a single changed byte keeps stock',async()=>{
 const control=new AbortController(),wire=sealedTexture();
 assert.equal(sha(wire),PLAN.packedSHA);
 const b=await readPackedMapleContact(wire,control.signal);
 assert.ok(b);assert.equal(sha(b),PLAN.sha);assert.equal(b.byteLength,252*150*2);
 wire[97]^=1;assert.equal(await readPackedMapleContact(wire,control.signal),undefined);
});
