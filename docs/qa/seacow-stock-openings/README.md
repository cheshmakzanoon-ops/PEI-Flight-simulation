# Seacow Head: intact procedural windows at a stock roofline

![Two native 1:1 Chase crops comparing the existing clipped upper window strips with the detached cleanup; complete window rows stay in place.](comparison.png)

This Three.js study targets **clipped procedural fragments**, not real window
locations. It does not reconstruct these two buildings from field photographs.
It leaves the roof shape, wall geometry, current appearance claim, original
window spacing, and Standard rendering unchanged. The nearby modeled lighthouse
and its existing exterior were active in the original stock-index batch.

The stock shader can stamp partial windows into the wall immediately below the
roof and give the silhouette a false notched edge. On twelve verified ordinary
wall UV rectangles of q03020 rows 48 and 168, the detached filter reduces only
fragments that need an aperture outside the original wall chart. Separate
gable-end charts, full windows, distant or ambiguous samples, all other owners,
and protected existing roof work were outside this study.

| Genuine Chase frame | Changed RGB pixels | Strong (>2 RGB codes) | Full control window pixels | Change outside the registered mask |
| --- | ---: | ---: | ---: | ---: |
| 21.5444 s | 246 | 232 | 705, none changed | 0 |
| 22.5000 s | 482 | 447 | 1,432, none changed | 0 |

Both are actual 1200 × 760, four-sample renderer exposures after a real Dispatch
Begin and a single trusted right-key input, with 48.81 virtual metres flown
between views. The independent native-scale review saw the roofline fragments
disappear and retained the existing full courses. Every changed pixel brightened:
no new dark line or dark pixel appeared in these two takes. The candidate did
not modify mesh positions, the UV or index buffers, pixel alpha, drawing order,
draw count (218 per arm), or submitted triangle count (241,734 per arm). Off and
restored arms matched the original pixel for pixel. No GPU speed measured here.

**Status: approved for detached comparison only.** Continuous motion across the
derivative-filter boundary, distant viewing, route transitions, and cold reload
still need checks before touching the shipped renderer.

[Download the lossless test capsule](native.zip) or follow the
[detached replay instructions](../../../tools/qa/seacow-stock-openings/).
