# Georgetown: a projected roof is not necessarily a visible roof

![Two unscaled original Georgetown flight crops paired with predicted shape bounds and actual visible diagnostic samples](georgetown-stock.webp)

On the existing **Georgetown harbour · low pass** flight, neither of the two original roof surfaces was visible in the first planned Chase frame. A few samples emerged four seconds later. Both candidates therefore failed the required two-view visibility check. **The original game scenery stayed in place. No survey points were retrieved for these buildings.**

| Stock roof | 14.022 s · visible pixels | 18.078 s · visible pixels |
| --- | ---: | ---: |
| q11220 / 148 | 0 | 18 |
| q11220 / 130 | 0 | 56 |

The plane moved 204.46 game metres. The thin rectangles in the diagnostic panels are the bounds of the projected old roof triangles; they are **not** observed roof pixels. Colored fill marks only the pixels where the two actual diagnostic draws differed. At the first frame, the original roof geometry projected across about 70 and 41 square pixels, yet neither old roof contributed color. The original near-aircraft/vegetated scene is retained, not removed for a clearer result. This test does not identify the specific occluding actor at every sample.

Both original roof spans, all six shared building attributes, the St David’s church exclusion index and school-wall material remained registered. Rendering with the original material restored the same full PNG and RGBA at both positions. The genuine draws cost 334/335 calls and 324,377/356,181 triangles, identically in each corresponding control. These shader-diagnostic controls do not estimate frame rate.

[Raw native receipt](georgetown-stock-native.json) · [Triangle and color checks](georgetown-stock-review.json) · [Compact evidence](georgetown-stock-capsule.json) · [Replay](../../../tools/qa/georgetown-stock-native/README.md)
