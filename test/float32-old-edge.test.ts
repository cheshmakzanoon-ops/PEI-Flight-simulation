import assert from 'node:assert/strict';
import test from 'node:test';
import { nearestFloat32OldEdge } from '../tools/qa/float32-old-edge.ts';

test('old facet diagonal has an actual Float32 sliver at regional coordinates', () => {
  const pick=nearestFloat32OldEdge([-2126.2138671875,423.0198059082031],
    [-2121.680419921875,418.65863037109375],[-2176.08251953125,470.990966796875],.0061);
  assert.ok(pick.oldLineDistanceM>.00014);
  assert.ok(pick.lineDistanceM<0.000009);
  assert.ok(pick.movementM<=.0061);
  assert.ok(pick.point.every(q=>q===Math.fround(q)));
});

test('exact inherited points and a zero movement limit remain literal', () => {
  const p=[5,5] as const;
  assert.deepEqual(nearestFloat32OldEdge(p,[4,4],[7,7],.05).point,p);
  const q=[5,6] as const;
  assert.deepEqual(nearestFloat32OldEdge(q,[4,4],[7,7],0).point,q);
});

test('routes a constant-axis old edge without division by zero', () => {
  const p = [1300.00390625,22] as const;
  assert.deepEqual(nearestFloat32OldEdge(p,[1300,21],[1300,24],.005).point,[1300,22]);
});

test('rejects fabricated native coordinates and unbounded work', () => {
  assert.throws(()=>nearestFloat32OldEdge([1/3,1],[1,1],[4,2],.1),RangeError);
  assert.throws(()=>nearestFloat32OldEdge([1,2],[1,1],[1,1],.1),RangeError);
  assert.throws(()=>nearestFloat32OldEdge([0,Math.fround(0.0001)],[0,-1],[1,1],.1),RangeError);
});
