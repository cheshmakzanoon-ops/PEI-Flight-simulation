/**
 * Necessary slope-feasibility bound, not a terrain solver. All coordinates
 * are in the same game's horizontal metre basis; vertical datum must agree.
 * Supply witnesses only when a straight path to each target remains in the
 * continuous heightfield governed by the same slope cap.
 */
export type TerrainPoint = readonly [x: number, z: number, height: number];

export function boundTerrainTransition(
  exterior: readonly TerrainPoint[],
  targets: readonly TerrainPoint[],
  maxSlope: number,
  tolerance: number,
): {
  p90UnavoidableErrorM: number;
  maximumUnavoidableErrorM: number;
  guaranteedOutsideTolerance: number;
  locallyIncompatibleTargets: number;
  passesNecessaryP90Check: boolean;
} {
  // The Lipschitz intersection only bounds individual targets; it places no
  // constraints on the slopes between candidate targets or on the topology.
  if (!Number.isFinite(maxSlope) || maxSlope < 0 ||
      !Number.isFinite(tolerance) || tolerance < 0 ||
      !exterior.length || !targets.length) {
    throw new RangeError('Finite non-negative limits and nonempty witnesses and targets are required.');
  }
  for (const set of [exterior, targets]) {
    if (set.some((p) => p.length !== 3 || p.some((value) => !Number.isFinite(value)))) {
      throw new TypeError('Terrain points must have three finite coordinates.');
    }
  }
  let locallyIncompatibleTargets = 0;
  const errors = targets.map(([x, z, wanted]) => {
    let low = -Infinity;
    let high = Infinity;
    for (const [outsideX, outsideZ, oldHeight] of exterior) {
      const radius = maxSlope * Math.hypot(x - outsideX, z - outsideZ);
      low = Math.max(low, oldHeight - radius);
      high = Math.min(high, oldHeight + radius);
    }
    if (low > high) {
      locallyIncompatibleTargets++;
      return Infinity;
    }
    return Math.max(0, low - wanted, wanted - high);
  }).sort((a, b) => a - b);

  // Linear interpolation equivalent to NumPy's default quantile for finite data.
  const rank = 0.90 * (errors.length - 1);
  const a = errors[Math.floor(rank)];
  const b = errors[Math.ceil(rank)];
  const p90 = a === b ? a : a + (rank % 1) * (b - a);
  return {
    p90UnavoidableErrorM: p90,
    maximumUnavoidableErrorM: errors[errors.length - 1],
    guaranteedOutsideTolerance: errors.filter((error) => error > tolerance).length,
    locallyIncompatibleTargets,
    passesNecessaryP90Check: locallyIncompatibleTargets === 0 && p90 <= tolerance,
  };
}
