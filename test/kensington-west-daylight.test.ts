import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {LinearFilter, NoColorSpace, RedFormat, UnsignedByteType} from 'three';
import {DAYLIGHT_GZIP} from '../src/render/kensington-west-daylight/authority.ts';
import {loadWestDaylight, traceWestDaylight} from '../src/render/kensington-west-daylight/west-baked-daylight.ts';

const sha = (v: string | Uint8Array) => createHash('sha256').update(v).digest('hex');
const old = JSON.parse(readFileSync(new URL('./fixtures/kensington-west-stock-ground-stages.json', import.meta.url), 'utf8'));
const payload = () => Uint8Array.from(gunzipSync(Buffer.from(DAYLIGHT_GZIP, 'base64')));

test('Kensington shadow texture is immutable by copy, linear R8 and one level', async () => {
 const source = payload();
 assert.equal(sha(source), 'cc055fbf109377469f32bc919d4d12ec6f27c05dac8bbf605bb951992816c1c4');
 const out = await loadWestDaylight(source);
 assert(out);
 assert.deepEqual([out.image.width, out.image.height, out.image.data.length], [176, 180, 31680]);
 assert.deepEqual([out.format, out.type, out.colorSpace, out.unpackAlignment], [RedFormat, UnsignedByteType, NoColorSpace, 1]);
 assert.deepEqual([out.minFilter, out.magFilter, out.flipY, out.generateMipmaps], [LinearFilter, LinearFilter, false, false]);
 source[158] ^= 128;
 assert.notEqual(source[158], out.image.data[158]);
 assert.equal(await loadWestDaylight(source), undefined);
 assert.equal(await loadWestDaylight(source.subarray(1)), undefined);
 out.dispose();
});

test('Kensington shadows preserve the complete vertex pass and only reduce direct light', async () => {
 const next = await traceWestDaylight(old, 'linked');
 assert(next);
 assert.equal(next.vertex, old.vertex);
 assert.equal(sha(next.fragment), 'a5710676bbdd0aa5c8842af71b8fc17b543a0d8ac2e7b8b51355bd6700facfac');
 for (const key of [/gl_FragColor\s*=.*$/gm, /gl_FragDepth\s*=.*$/gm, /#define.*$/gm]) {
  assert.deepEqual(next.fragment.match(key), old.fragment.match(key));
 }
 assert(next.fragment.includes('(.90+.31*light*(1.-strength))/(.90+.31*light)'));
 assert.equal(await traceWestDaylight({...old, vertex: old.vertex + ' '}, 'linked'), undefined);
 assert.equal(await traceWestDaylight(old, 'raw'), undefined);
});

test('Kensington direct daylight is confined to the existing reserved street pass', () => {
 const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
 assert(main.includes('!!westDaylight&&!!victorianBlock&&armHistoric&&westDaylight.ready()'));
 assert(main.includes('active:()=>active()&&view.cameraInBlockSurvey(camera)'));
 assert(main.includes('block&&stripe&&daylightFlight===f&&bright?.valid()'));
 assert(main.includes("ground&&(outcome.surfaces.R!=='replaced'||outcome.state!=='block')"));
 assert(!main.includes('scope.paint([slot,...(ground?'));
});
