import test from 'node:test';
import assert from 'node:assert/strict';
import { composeNeutralSourisCover } from '../src/render/souris-west-art/sourced-cover-composer.ts';
import { SOURIS_COVER } from '../src/render/souris-west-art/sourced-cover-pin.ts';

const p = SOURIS_COVER.plane;
const header = 'varying vec3 tint,wp,normalW;varying float roof,facade;';
const projection = 'gl_Position=projectionMatrix*viewMatrix*p;';
const lighting = ' c*=.61+.51*k;';
const vertex = header + ' void main(){ proudExisting16(); ' + projection + ' }';
const fragment = header + ' void main(){ proudExisting16(); ' + lighting + ' }';

test('lower and shade only the 84 position ordinals of the measured shell, after existing window setup', () => {
  const result = composeNeutralSourisCover(vertex, fragment, p, 'shader-owned');
  assert.ok(result);
  assert.match(result.vertex, /gl_VertexID>=25401&&gl_VertexID<25485\?\(gl_VertexID<25461\?1:2\):0/);
  assert.match(result.vertex, /if\(srNeutralCoverFace>0&&position\.y==22\.34981918334961\)/);
  assert.equal(result.fragment.includes('discard'), false);
  assert.equal(result.fragment.split('proudExisting16(); ').length, 2);
  assert.equal(result.vertex.split(projection).length, 2);
  assert.equal(result.fragment.split(lighting).length, 2);
});

test('refuse missing, doubled or previously patched recipe tokens and invalid roof planes', () => {
  assert.equal(composeNeutralSourisCover(vertex + projection, fragment, p), undefined);
  assert.equal(composeNeutralSourisCover(vertex, fragment.replace(lighting, ''), p), undefined);
  assert.equal(composeNeutralSourisCover(vertex, fragment, [0,0,22.34,0,0]), undefined);
  assert.equal(composeNeutralSourisCover(vertex, fragment, [0,0,20.46,0.30,0]), undefined);
  assert.equal(composeNeutralSourisCover(vertex, fragment, [Infinity,0,20.46,0,0]), undefined);
  const once = composeNeutralSourisCover(vertex, fragment, p, 'shader-owned');
  assert.ok(once);
  assert.equal(composeNeutralSourisCover(once.vertex, once.fragment, p), undefined);
});

test('detached baked material study does not alter owner vertex positions', () => {
  const copy = composeNeutralSourisCover(vertex, fragment, p);
  assert.ok(copy);
  assert.equal(copy.vertex.includes('srMoved'), false);
  assert.equal(copy.fragment.includes('srNeutralCoverFace==2'), true);
});
