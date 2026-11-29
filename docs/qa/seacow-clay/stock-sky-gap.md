# Seacow Head: the pale line is not the new material

The original ordinary Chase frames show a pale slit above parts of the
regular bank. The sampled RGB **201, 210, 216** matches the renderer’s
horizon-sky fallback. In the [ray proof](stock-sky-rays.json) the
original bank is too short at sample centres and both the land and water
shaders discard the corresponding hits. The old land and water surfaces
are at different heights and therefore use different X/Z points of the
**same** signed Cover texture. This can reject both along one ray
without either entire material being absent.

The two views contained 80 and 141 candidate pixel centres of that
color. Among them 39 and 94 were empty in both tested multisample-ray
patterns and at the centre. Edges with mixed sample ownership were
not treated as fully empty. This is a captured CPU ray reconstruction,
not a claim to have read a proprietary hardware sample order.

## Two repairs ruled out before native trials

1. **Extend the exact old crest up to the existing near ground.** On the
   first old span, a narrow candidate piece lies inside the freeze's
   conservatively positive model land. It reached no clear centre at
   the first view and only one mixed-edge centre at the second. The
   neighboring span is not positive land at its old line with this guard.
   A blanket extension would make unsupported shoreline opaque.
2. **Follow the first positive code inward across the same two source
   cells.** In the [independent topology check](shared-positive-contour.json),
   the cells are diagonal neighbors. They meet only at one exact old
   texel with stored G=128, which is signed zero in this game. The
   requested positive G=129 contour cannot cross that point. The
   [bilinear edge helper](../../../tools/qa/bilinear-shore-scope.mjs)
   reproduces the necessary shared-point check without inventing new
   ground or water. It does not claim to select a full in-cell path.

Both candidate repairs remain disabled. No stock land, depth, shoreline
or aircraft contact changed. A different future repair needs independent
source support and original native frame comparisons, including the
same old sky, water, ground and neighboring material controls.

[Reproduce both held routes and the original ray evidence](../seacow-sky-gap/).
