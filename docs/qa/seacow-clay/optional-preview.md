# Seacow Head clay material preview

**Optional local material study.** From Dispatch, select **Seacow Head ·
coastal pass** and use the clay material card, or open
`?departure=seacow-head-coast&seacowClayPreview=1`. Wait for
**Seacow Head clay material preview ready**, then click **Begin flight**
while still in Dispatch. The treatment is only visible from the Chase
camera during the approach.

The optional finish gives the red clay less regular marks and less
prominent small detail at a distance. It was painted for the signed
existing faces, not modelled from a photograph. The bank shape, pale
gap, water, aircraft behavior and nearby scenery are unchanged.
The [comparison images](README.md) show the original bank and the
detached finish at its native size.

The flight remains on the original coast if it begins before the
preview is ready. The preview does not return after leaving Chase or
using the atlas to start another flight. Return to Dispatch for a fresh
flight. Remove the option to compare with the unmodified material.
Other routes and the default version do not load this preview.

![Original-size matched Chase crop pairs](optional-moving-comparison.webp)

The optional player validation used the original default-size Chase camera
and a trusted Begin after a completed Dispatch-ready render. Both selected
moving views were captured from the actual simulator, 100.7 m apart.
Every observed pixel change stayed inside the existing signed bank
faces. The old image restored exactly. The two comparisons added no
draws or triangles.

| Chase view | Pixels over six RGB codes | Median signed darkening |
| --- | ---: | ---: |
| 16.022 s | 3,073 | 12.503 |
| 18.011 s | 5,506 | 13.006 |

The median paired CPU submit increase was 0.15 ms across 24 alternating
pairs on the local software-rendered test setup (90th percentile
0.87 ms). These are **not GPU frame times or a desktop FPS benchmark**.
The unselected Standard page did not request the preview module. The
[paired native records](optional-native-receipt.json),
[independent review](optional-independent-review.json),
[early/malformed launch controls](optional-early-controls.json), and
[warmed view and atlas controls](optional-reentry-controls.json) retain
the coverage, readiness, and fallback evidence. See the
[replay harness](../../../tools/qa/seacow-clay-live/) for the exact player
source registration, normal route and shader comparison.

The [independent launch review](optional-consent-review.json) rechecked
all six controls against the same compiled player.

A [separate software queue timing run](optional-software-timer.json)
returned 24 SwiftShader pairs. Typical full-frame commands took about
0.9 seconds on that software renderer. Paired per-view medians were
+0.88 ms and −27.28 ms; pooled 90th percentile was +31.84 ms. Both
views included positive and negative differences. This check found
no consistent increase and does not establish a speedup, desktop GPU
cost, or a frame-rate guarantee.
