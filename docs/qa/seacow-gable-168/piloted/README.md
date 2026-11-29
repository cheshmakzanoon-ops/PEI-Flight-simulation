# A piloted closer look at the Seacow Head gable

![Native-size comparisons and labelled two-times ridge details](comparison.webp)

The roof in the [straight offshore flight](../README.md) was visible but small. This second, detached comparison uses the same historical model, the same standard departure and the ordinary Chase camera. A real right-arrow key press from game time 2.089 to 3.311 seconds banks the aircraft; the controls then remain neutral. The camera was never aimed separately, moved by the test, or zoomed.

| Flight time | Distance from camera to house | Projected house width | Changed pixels |
|---|---:|---:|---:|
| 21.58 s | 224 m | 61 px | 1,152 |
| 22.54 s | 183 m | 89 px | 2,179 |

The two positions are 49.44 m apart; the aircraft stays more than 83 m above the simulated ground. The nearer frame makes the lower, asymmetric crest and the amount of visible upper wall easier to see. The roof colour and the repeated dark facade openings are still the original generic finish. Near the eaves those openings can look clipped. This is an improvement in the historical envelope, not a photoreal facade, a claim about current roofing material or an installed scenery upgrade.

Both 1,200×760 exposures preserve the original bank, ocean, canopy, road and all neighboring buildings. The indexed lighthouse replacement is still intact. In contrast to the two original neutral views, all four lighthouse parts are genuinely outside the closer cameras’ frusta. The independently measured nearest margin is 99.0 / 130.5 m. Each pair uses 218 calls and the same original per-pose triangle total; 432 / 1,129 pixels change by more than two RGB levels. Of these, 274 / 832 are fully in a roof role in at least one arm, and 57 / 467 are fully in the roof in both. Zero colour or marker changes occur outside the projected existing house faces. Alpha, gate-off, restored and repeated views match exactly. The shared lower-wall samples have maximum differences of three and two code values; the whole wall framebuffer is not claimed identical.

See the [independent raw review](independent-native.json), [full optical, pose and input receipt](optical.json), [optics prelock](../../../../tools/qa/seacow-gable-168/piloted/prelock.md) and [reproduction instructions](../../../../tools/qa/seacow-gable-168/piloted/README.md). No new point-cloud samples or photo textures were needed for this comparison.

The [later outer-edge check](../eave-hold.md) held this model out of
playable scenery even after the positive closer rendering.
