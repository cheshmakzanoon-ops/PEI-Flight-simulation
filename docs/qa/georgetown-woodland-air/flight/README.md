# Georgetown · Distant woodland

![Actual Georgetown Chase flight, original on the left and the optional woodland airlight on the right](actual-flight.webp)

**How to try it:** choose **Georgetown harbour** in Dispatch, select **Preview Georgetown distant woodland**, wait for **“Georgetown woodland airlight preview ready.”**, then select **Begin flight** in **Chase**. Look past the near crowns: the trees across the harbour soften into the same air as the ground. Select **Turn off Georgetown distant woodland** in Dispatch to go back. You can also open `?departure=georgetown-low&georgetownWoodlandAir=1`.

**Use a tested viewport: 1,200 × 760 at 1×, [1,280 × 720 at 1×](../widescreen/), or [960 × 608 CSS pixels on a 2× browser display](../hidpi/) with 1,440 × 912 internal rendering.** All need ordinary WebGL 2 and four-sample antialiasing. If the viewport matches none of these formats, the original assets are unavailable, or you begin before Ready, that flight keeps the original appearance. A normal pause keeps an already active appearance. Opening the flight atlas or help, changing camera or render size, or losing the graphics context retires it; merely returning does not turn it back on. Re-enter Dispatch and begin a fresh ready flight. Standard scenery without this choice never loads the optional renderer.

## What changed

Only one 576 × 576 m group of regular simulator woodland is eligible. Its leaves use the existing ground's atmospheric light, based on each visible fragment's real height and camera distance, before the original tone mapper. The effect eases in across 72 m at both the tree roots and its projected leaves, is absent below 280 m slant distance, and fades away entirely by 2,048 m. No flat tint on the town, new trees or changed foliage pictures. The original sun response, transparency, leaf holes, shadows, geometry, terrain, water, buildings, flight and collision remain in place. The area and light describe the simulator, not surveyed individual trees or current weather.

The two rows above use the actual selected option from one trusted, normally advancing flight, separated by 199.98 m. The crops are original pixels, 1:1. The real opt-in program and the genuine original program were observed on the same sorted tree draw. Neither displayed image uses the diagnostic palette:

| Chase time | Signed roots submitted | Actually visible canopy pixels | Fully covered pixels changed >2 levels | Changed outside signed trees |
| --- | ---: | ---: | ---: | ---: |
| 14.078 s | 1,160 | 13,116 | 10,757 | 0 |
| 18.044 s | 1,258 | 25,883 | 21,163 | 0 |

The complete near and unrelated far control pixels were unchanged (12,367 + 13,229, then 119,095 + 10,505); the same original shadow program and vertex binding were submitted. No opacity or native draw-count difference. Forest producer revisions **9 → 11** certify that the original stream actually changed during flight; the revision-bound admission rescanned only on new rosters.

## Cost and bounds

No new geometry, image upload, shadow or draw in the accepted route. One optional shader/program is prepared at Dispatch and a compact 288-byte set records the originating regular forest cells. This is **not free GPU work**: eight alternating pairs of asynchronous crown-draw timers on software WebGL at one startup pose measured medians of 61.28 ms original and 70.62 ms selected. Differences varied by pair. This was neither a consumer GPU benchmark nor whole-flight FPS. Across those pairs the already-warmed program, texture and geometry counts and original upload versions were unchanged.

Two complete controlled renderings at a camera offset 2,049 m outside the west edge were pixel-identical; returning to the original camera restored eligibility. The separate stale-upload, genuinely lost/restored graphics context and missing-length oversized HTTP response retained the original without a new grant. These fault and camera tests are not natural flight trajectories.

[Recorded source, pixels and replay](../../../../tools/qa/georgetown-air-option/README.md) · [Independent live optical adjudication](independent-native.json) · [Independent stress adjudication](stress-independent.json) · [Earlier detached art study](../README.md).
