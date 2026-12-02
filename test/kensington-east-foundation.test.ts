import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { ClampToEdgeWrapping, LinearFilter, NoColorSpace, RGFormat, UnsignedByteType } from 'three';
import { decodeFixture, detachedData, onlyLighting, plan, shapeSafe } from '../src/render/kensington-east-light/foundation-transfer.ts';
import { packedText } from '../src/render/kensington-east-light/sealed-east-ground-data.ts';

const compressed=()=>Uint8Array.from(Buffer.from(packedText,'base64'));
const raw=Uint8Array.from(gunzipSync(compressed()));
test('signed East ground payload keeps both channels, shoulder and clamp',async()=>{
  assert.equal(shapeSafe(raw),true);
  const t=await detachedData(compressed(),new AbortController().signal);
  assert.ok(t);
  assert.equal(t.format,RGFormat); assert.equal(t.type,UnsignedByteType);
  assert.equal(t.image.width,plan.size[0]); assert.equal(t.image.height,plan.size[1]);
  assert.equal(t.unpackAlignment,1); assert.equal(t.flipY,false);
  assert.equal(t.generateMipmaps,false); assert.equal(t.colorSpace,NoColorSpace);
  assert.equal(t.magFilter,LinearFilter); assert.equal(t.minFilter,LinearFilter);
  assert.equal(t.wrapS,ClampToEdgeWrapping); assert.equal(t.wrapT,ClampToEdgeWrapping);
  assert.deepEqual(Uint8Array.from(t.image.data as Uint8Array),raw);
  t.dispose();
});
test('missing, invalid, or obsolete fixture is not admitted',async()=>{
  const stop=new AbortController();stop.abort();
  assert.equal(await decodeFixture(compressed(),stop.signal),undefined);
  assert.equal(await decodeFixture(compressed().subarray(1),new AbortController().signal),undefined);
  const bad=compressed();bad[bad.length-7]^=1;
  assert.equal(await decodeFixture(bad,new AbortController().signal),undefined);
  const bleed=raw.slice();bleed[0]=1;
  assert.equal(shapeSafe(bleed),false);
});
test('East foundation attenuation is local, monotone, and separates direct from ambient',()=>{
  for(const s of [0,.25,.7,1]){
    const original=.90+.31*s;
    assert.equal(onlyLighting(s,[.5,1],0),original);
    assert.equal(onlyLighting(s,[0,0],1),original);
    assert.equal(onlyLighting(s,[.4,.25],NaN),original);
    assert.ok(onlyLighting(s,[.4,0],1)<original);
    assert.ok(onlyLighting(s,[.4,.25],1)<=onlyLighting(s,[.4,0],1));
    assert.ok(onlyLighting(s,[.4,.25],1)<=onlyLighting(s,[.4,.25],.5));
  }
});
