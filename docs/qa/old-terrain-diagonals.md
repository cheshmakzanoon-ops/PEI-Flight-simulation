# Preserve the old triangle through Float32 terrain joins

A regular terrain quad is two distinct planes in this renderer. New
join vertices are stored as Float32. Independently rounding east/south
coordinates can move a generated point across the old diagonal, even
when its Y was calculated from the correct plane. A height check at
vertices then misses a narrow wedge between the old and new surfaces.

For an already pinned, zero-correction interior knot, the
[bounded lattice search](../../tools/qa/float32-old-edge.ts) enumerates
representable positions on one horizontal axis and picks the companion
coordinate closest to the original physical line. It minimizes
perpendicular error first, coordinate motion second. It never consults
new survey heights or held controls. After moving a generated vertex,
the producer must preserve the original texture mapping and reseat Y to the exact old *triangular plane* at the new
packed X/Z. Original mesh vertices and diagonal endpoints are immutable.

This check is an authoring aid, not a rendering feature. Independently
check both original planes against every actual child triangle joined
to an unchanged collar. Include the continuous closed buffer, not only
the stored vertices. Confirm native index winding, paired edges, and
unmodified old outside records as separate checks.

One dry western field candidate rebuilt exactly with this implementation:
12 generated zero-correction knots moved by at most **4.80 mm** and the
worst old-diagonal offset dropped from **0.149 mm** to **0.000404 mm**.
The maximum old-surface difference in the exact closed two-metre
collar dropped to about **0.473 µm** in the detached triangle check.
This refers to computer representation error, not survey accuracy or
surface agreement at a new elevation. No altered field or flight is
admitted by this change.

```sh
node --experimental-strip-types --test test/float32-old-edge.test.ts
```
