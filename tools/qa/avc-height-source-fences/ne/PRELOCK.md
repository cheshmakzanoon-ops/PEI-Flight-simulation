# AVC /93: separately registered northeast lobe and raised center

This is independent of the SW [6,59] held effort. On the current official
UPEI map this is part of AVC #27, not a named program/door survey. The
2026 schematic supports broad connected plan only. Datum and levels
come from registered 2020 terrain/surface samples (CGVD2013). Same
acquisition and prior qualitative source characterization seen, not a
new campaign/complete off-site test. No color/photographic asset.

Use source order [38,39,40,41,42,43,44], chord [44,38] at two exact old
corners, and physically complementary stock parent polygon only. Every
qualifying fixed closed physical 1m-cell center is >1.5m from any rim
and actual dividing chord; admissible finite DSM/DTM raised [2.65,27]m.
Require ≥1,900 training/held support combined, ≥96% valid in the
geometric center set, ≥850 train and ≥420 held, no relocation. Whole E/N
5m original blocks satisfying (floor(E/5)+2 floor(N/5))%4 == 0 held,
one closed 1m near-held exclusion for TRAIN only. Assess all withheld
points including mixed/inconsistent roofs; do not remove high artifacts
after seeing values. Old constant 45.1370239258m is the exact comparison.

Known qualitative roof: broad shallow lower envelope and a single
smaller interior raised flat core. Axes from average of exact ordered
long edges [39,40] and [42,41]. Candidate: one lower plane, one inner
rectangle aligned on those axes and supported on each of its four
sides. Training lower baseline median; central seeds are trained DSM
above median+2.50m and below median+7.00m. Min 65, robust trained 3/97%
bounds; floor and ceiling boundary search at fixed .5m increments ±2m.
Never infer expansions from point labels/held. Core size at least 5m
each side, max 13% wing area, full closed region at least 2.5m from
the original rim and joining cut. Both areas need data: ≥65 train inner
and ≥600 train outer. Choose only train Huber cost (delta .8, deterministic
lex tie). Median or plane fit robustly from training remaining low shell,
bounded lower slope <=.016m/m and choose plane only if it reduces
training mean Huber ≥.015. No added geometry inside either plateau.
Outer spread around 1.5m is known qualitatively; accepting a visually
necessary lower gross plane here is not a roofing drainage survey.

After selection, both measured height levels must differ 3.3–6.4m and
lower original plane must stay at least 12m below the old flat roof.
Held pooled abs P90<=1.24m, P95<=1.78, absolute signed median<=.32m.
Held inner ≥32 / P90<=1m; outer ≥350 / P90<=1.22m. At least 8 geometrically
valid matching train cells per side in both inner and outer 2.75m
bands; source support missing/refusal is a genuine HOLD. Both models
must improve overall held P90 by >=9m and return a closed wall/top
locally. New resampled roof still a plausible historical representation,
not construction or present exact building/foot/lighting authority. 
If sources fail for the whole enrolled wing, no model/geometry, retune,
roof motion, adjustment to this shape, or lowering the acceptance gate.
