/** Offline, bounded old-facet diagonal snapping for baked Three.js geometry. */
export type NativeXZ = readonly [x: number, z: number];
type EdgePick = Readonly<{
  point: NativeXZ;
  movementM: number;
  lineDistanceM: number;
  oldLineDistanceM: number;
}>;

const store = new ArrayBuffer(4);
const f32 = new Float32Array(store);
const bits = new Uint32Array(store);
const maxLatticeSteps = 4096;

function neighbor(q: number, above: boolean): number {
  if (q === 0) return above ? 2 ** -149 : -(2 ** -149);
  f32[0] = q;
  bits[0] += (q < 0 ? !above : above) ? 1 : -1;
  return f32[0];
}
const compare = (a: readonly number[], b: readonly number[]) => {
  for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] - b[k];
  return 0;
};

/**
 * Search the local Float32 lattice for a point closest to the old diagonal.
 * Ties favor minimum point motion, then lexicographic X/Z. The objective
 * is geometric and never uses new terrain samples, held controls or Y.
 *
 * Use only on generated, zero-authority interior edge vertices. Recompute
 * their old physical Y and UV after rounding X/Z, preserve all original
 * endpoints, and independently check the real triangle/collar intersections.
 * This coordinate choice is not by itself an equality or seam proof.
 */
export function nearestFloat32OldEdge(
  original: NativeXZ, a: NativeXZ, b: NativeXZ, maximumMoveM: number,
): EdgePick {
  if (!Number.isFinite(maximumMoveM) || maximumMoveM < 0 ||
      [original, a, b].some(p => p.length !== 2 || p.some(q => !Number.isFinite(q) || Math.fround(q) !== q))) {
    throw new RangeError('This search requires finite lattice coordinates and a finite movement bound.');
  }
  const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
  if (!length) throw new RangeError('Old edge must not be degenerate.');
  const cross = (x: number, z: number) => Math.abs((x-a[0])*dz-(z-a[1])*dx);
  let best: readonly [number, number, number, number]=[cross(...original),0,...original];
  const oldLineDistanceM=best[0]/length;
  if (!maximumMoveM || best[0]===0) return {point:original,movementM:0,lineDistanceM:oldLineDistanceM,oldLineDistanceM};

  // A constant-axis edge needs no enumeration: project along the finite
  // interval and choose the closest representable coordinate inside the disk.
  if (!dx || !dz) {
    const alongAxis = !dx ? 1 : 0, acrossAxis = 1-alongAxis;
    const along=Math.max(Math.min(a[alongAxis],b[alongAxis]),Math.min(Math.max(a[alongAxis],b[alongAxis]),original[alongAxis]));
    const delta=along-original[alongAxis];
    if (Math.abs(delta)<=maximumMoveM) {
      const reach=Math.sqrt(Math.max(0,maximumMoveM**2-delta**2));
      const lo=original[acrossAxis]-reach,hi=original[acrossAxis]+reach;
      const bound=Math.fround(Math.max(lo,Math.min(hi,a[acrossAxis])));
      for (const u of [neighbor(bound,false),bound,neighbor(bound,true)]) {
        const pt:NativeXZ=alongAxis===0?[along,u]:[u,along];
        const moved=Math.hypot(pt[0]-original[0],pt[1]-original[1]);
        const choice=[cross(...pt),moved,...pt] as const;
        if (moved<=maximumMoveM&&compare(choice,best)<0) best=choice;
      }
    }
    return {point:[best[2],best[3]],movementM:best[1],lineDistanceM:best[0]/length,oldLineDistanceM};
  }

  // Enumerating the wider-spaced axis controls work near large game offsets.
  const ulp = (q: number) => Math.abs(neighbor(q,true)-q);
  const i = ulp(original[0])>=ulp(original[1]) ? 0 : 1;
  const j = 1-i, slope=(b[j]-a[j])/(b[i]-a[i]);
  const lower=original[i]-maximumMoveM, upper=original[i]+maximumMoveM;
  let q=Math.fround(lower), attempts=0;
  if (q<lower) q=neighbor(q,true);
  for (;q<=upper;q=neighbor(q,true)) {
    if (++attempts>maxLatticeSteps) throw new RangeError('Local Float32 edge search exceeds the offline step limit.');
    if (!Number.isFinite(q)) break;
    const fraction=(q-a[i])/(b[i]-a[i]);
    if (fraction<0||fraction>1) continue;
    const ideal=Math.fround(a[j]+(q-a[i])*slope);
    if (!Number.isFinite(ideal)) continue;
    // If the unconstrained line is outside the Euclidean motion disk, the
    // closest permissible companion coordinate lies against the disk rim.
    const along=q-original[i], remaining=Math.sqrt(Math.max(0,maximumMoveM**2-along**2));
    const lower=Math.fround(original[j]-remaining), upper=Math.fround(original[j]+remaining);
    const center=Math.min(upper,Math.max(lower,ideal));
    for (const w of [neighbor(center,false),center,neighbor(center,true)]) {
      const x=i===0?q:w, z=i===0?w:q, moved=Math.hypot(x-original[0],z-original[1]);
      if (moved>maximumMoveM) continue;
      const choice=[cross(x,z),moved,x,z] as const;
      if (compare(choice,best)<0) best=choice;
    }
  }
  return {point:[best[2],best[3]],movementM:best[1],lineDistanceM:best[0]/length,oldLineDistanceM};
}
