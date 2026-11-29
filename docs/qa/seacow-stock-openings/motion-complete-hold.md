# Seacow window motion: completed replay, default stays unchanged

The same detached [sixteen fixed exposures](../../../tools/qa/seacow-stock-openings/motion/LOCK.md) ran to completion with a longer wall-time budget, no shader or time-window edits, and no reused frames from the [incomplete first flight](motion-first-flight.json). A real Dispatch Begin and trusted right-key press/release were followed by neutral input. The 1200 × 760 Chase views advanced from 14.05556 to 23.01111 simulation seconds and travelled 458.255 virtual metres. No new geometry or real-world reference was introduced.

The [independent exact RGBA recheck](motion-complete-original-ramp.json) restored the original bytes at all sixteen exposures and found no alpha, drawing-order, or draw-count/triangle-count changes within any comparison. Every changed pixel brightened. The original predeclared motion policy nevertheless failed in three image locations across two exposures:

| Predeclared gate | Actual result |
| --- | --- |
| Ordering around the fixed half-gain anchor | **1** pixel at 20.67778 s |
| Exactly unchanged mixed retained-window pixels | **2** pixels at 23.01111 s |
| Exactly unchanged fully covered retained-window pixels | **0** changes |
| Outside the independent role, far-off, full-on anchor, luma direction and anchor-range limits | **0** failures |

At the first failure, the [specific pixel](motion-complete-half-cell-explanation.json) encoded cell 20, but its unpadded original projected pixel square has positive support from cells **17 and 21 only**. It is possible for these two physical identifiers to resolve to the recorded code, so the width-band code is not reliable at that point. The native colour still fails the original recording rule. At the later two pixels, the retained A/B marker differs by 191 colour levels and the eligible A/B role by 63 and 64 levels, respectively. Both modes coexist within each resolved four-sample pixel; newly visible RGB changes there were 4 and up to 25 levels. Neither test measures the colours of every individual unblended retained sample. This interpretation does **not** waive any original failure.

The supplementary [physical window-cell method](motion-physical-cell-proof.md) independently kept **1,593** of **2,102** complementary-endpoint candidates as unique matching cells. **509** had multiple geometrically possible cells, 12 of which did not intersect the decoded identifier itself. Seven rigorously matched fixed cells, 16/26/27/51/52/53/54, had at least two matching pixels in each of at least three genuine exposures per band. This verifies that the actual camera did traverse all three bands on the same original cells. It does not overturn the predeclared optical or mixed-sample limits. **HOLD: no default rendering, source structure, contact or performance change.**

[Original-gate recheck](motion-complete-original-ramp.json) · [Independent cell counts](motion-physical-cell-complete.json) · [Compact encoded/camera inputs](motion-physical-cell-complete.json.gz)

To reproduce, record the unchanged detached sequence as in the [replay instructions](../../../tools/qa/seacow-stock-openings/motion/README.md). Then run:

```sh
audit=tools/qa/seacow-stock-openings/motion
python "$audit/verify-frozen-ramp.py" /tmp/seacow-motion/raw
```

The separate exact-projection checker also accepts this page's compact capsule, using the same instructions as the [first flight](motion-physical-cell-proof.md). The capsules describe the virtual scene only and contain no source images or field measurements.
