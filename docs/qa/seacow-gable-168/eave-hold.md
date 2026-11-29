# Seacow Head gable: outer-edge check held

The [two closer piloted comparisons](piloted/) show a real, more legible pitch on the historical three-dimensional study. The [original inner-roof test](README.md) also remains positive: 59 held historical sample cells gave **0.293 m** 90th-percentile absolute height error, compared with **1.004 m** for the vertically aligned stock gable. Those are valid results for a dated sampled roof core, not the entire roof edge.

**The same frozen roof did not pass the new eave check.** In the previously excluded 0.15–0.40 m inward band, 44 original distinct positive building pulses occupied 43 tangent slots. The fitted edge's median absolute error was **0.137 m**, but its 90th-percentile error reached **0.520 m** against the predeclared **0.380 m** limit. On one of the four numbered edges the fit was consistently low (signed median **−0.519 m**, P90 absolute **0.553 m**). The fixed narrow crest-end windows also did not contain the required two occupied slots on both sides of both ends. The legacy height comparisons improved, but neither improvement nor the close rendered frames overrides those absolute and coverage failures.

## Frozen rule and evidence boundary

- One existing anonymous AEB owner, q03020 row 168. Fit and actual stock comparator were left unchanged, including the previous comparison-only alignment. No points from any of the 217 original training/held bins were eligible. The original four footprint edges, 0.65 m corner reserve, fixed tangent bins, signed crest-side cutoffs, and positive building-only first-and-single return rule were fixed before the source was reconsidered.
- The complete predeclared geometry was present in the authenticated local cache of the [same original 2020 NRCan object](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_337000_696000.copc.laz), under [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). No additional bytes were requested. Missing coverage at a crest end means insufficient qualifying returns inside the fixed window, not a missing download or proof about the real eave. The study is spatially disjoint within one historical acquisition, not confirmation from another survey date.
- Four edges were individually scored. Absolute P90 ≤0.38 m globally, ≤0.50 m per edge, and complete independent coverage on both signed sides of each crest end were mandatory. All limits and the exact per-edge counts are in the [aggregate receipt](eave-hold.json). Small endpoint groups are reported by counts and aggregate bounds only, not recoverable residuals.

This is a **hold for scenery**: no source retake, wider search, alignment change, model refit or Standard installation. The prior detached historical comparison remains available on its own stated limits. Nothing here establishes present geometry, wall finish, roof material, exact overhangs, a current household or photographic appearance.

From the repository root, run the standard-library-only aggregate verifier:

~~~sh
python tools/qa/seacow-gable-168/verify-eave-hold.py
~~~

It recomputes the decision from the archived counts and robust errors, not from raw sensor observations. There are no laser positions, heights, small-cell errors, image assets, browser steps, or network calls in this check.
