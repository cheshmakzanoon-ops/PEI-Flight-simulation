# Souris waterfront: a framed side wall

On the existing Souris waterfront pass, a low brick-coloured side wall
can show recessed window boxes, divided frames, and tinted glass. The
four groupings are representative scenery, not a survey. The roof,
footprint, neighbouring buildings, vegetation and pavement are unchanged.

This refinement uses the existing wall draw. It adds 88 local triangles
and no texture or new draw calls. Its shoulder fades back into the
original wall beside the trees. It does not colour across that transition.

Use the normal Chase view, 1080 × 700 at 1×. The existing Cover material
remains available. Preparation never delays takeoff. If you start before
the refinement is ready, or the additional asset is unavailable, the
original frontage remains. A fresh run may prepare the new material.

## Verified development build

Two ordinary Chase frames drew the new wall with the original road,
ground and later scene draws still in place. Denying just the new lazy
asset restored the original Cover in two further views during a separate flight. The benchmark
used one fixed, naturally reached view, 16 warm-up pairs, and 40 timed
pairs on the same cloud WebGL renderer. The overall 95th percentile was
8.1 ms before and 5.9 ms with the recesses. The median paired change was
+0.55 ms; the alternate was slower in 32 of 40 pairs. These measurements
support the specific release budget, not a general speed or FPS gain.
