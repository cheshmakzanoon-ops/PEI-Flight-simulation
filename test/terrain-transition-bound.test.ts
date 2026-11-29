import assert from 'node:assert/strict';
import test from 'node:test';
import { boundTerrainTransition } from '../tools/qa/terrain-transition-bound.ts';

test('measured cliff can require a broader transition to remain below slope limit', () => {
  const targets = [[50_000, 45_000, 4]] as const;
  const close = [[50_001, 45_000, 0]] as const;
  const wide = [[50_004, 45_000, 0]] as const;
  assert.deepEqual(boundTerrainTransition(close, targets, 1.75, 0.85), {
    p90UnavoidableErrorM: 2.25,
    maximumUnavoidableErrorM: 2.25,
    guaranteedOutsideTolerance: 1,
    locallyIncompatibleTargets: 0,
    passesNecessaryP90Check: false,
  });
  assert.equal(boundTerrainTransition(wide, targets, 1.75, 0.85).passesNecessaryP90Check, true);
});

test('uses diagonal projected distance and both sides of the immutable exterior', () => {
  const actual = boundTerrainTransition([[3, 4, 2], [-3, -4, 6]], [[0, 0, -2]], 1, 3);
  assert.equal(actual.p90UnavoidableErrorM, 3);
  assert.equal(actual.guaranteedOutsideTolerance, 0);
  assert.equal(actual.passesNecessaryP90Check, true);
});

test('reports incompatible immutable data even if a quantile might hide it', () => {
  const actual = boundTerrainTransition([[0, 0, 0], [1, 0, 5]], [[0.5, 0, 2]], 2, 8);
  assert.equal(actual.locallyIncompatibleTargets, 1);
  assert.equal(actual.p90UnavoidableErrorM, Infinity);
  assert.equal(actual.passesNecessaryP90Check, false);
});

test('uses interpolated P90 on all eligible measured locations, without filtering outliers', () => {
  const data = boundTerrainTransition([[0, 0, 0]], [[1, 0, 0], [2, 0, 3]], 0, 2.6);
  assert.equal(data.p90UnavoidableErrorM, 2.7);
  assert.equal(data.guaranteedOutsideTolerance, 1);
  assert.equal(data.passesNecessaryP90Check, false);
});

test('rejects invalid data and vacuous witnesses', () => {
  const point = [[0, 0, 0]] as const;
  assert.throws(() => boundTerrainTransition([], point, 1, 1), RangeError);
  assert.throws(() => boundTerrainTransition(point, [], 1, 1), RangeError);
  assert.throws(() => boundTerrainTransition(point, point, -1, 1), RangeError);
  assert.throws(() => boundTerrainTransition(point, point, 1, Infinity), RangeError);
  assert.throws(() => boundTerrainTransition([[NaN, 0, 0]], point, 1, 1), TypeError);
});
