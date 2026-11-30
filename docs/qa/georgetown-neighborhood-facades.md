# Georgetown neighborhood façades | optional flight preview

The optional Georgetown test gives existing ordinary building walls a
less repetitive sash, siding and storefront treatment. It retains
the geographic building footprints, roofs, and flight and doesn't
describe the actual location or construction of specific openings. The
original St. David's and school artwork retain their separate scene
owners. This is a modeled neighborhood material pass, not a survey or
an island-wide upgrade.

## Open the preview

Serve the built simulator as described in the [project README](../../README.md).
Open the local build with the literal option:

```text
?departure=georgetown-low&neighborhoodFacadeStudy=1
```

Use Standard and Chase with a 1200 × 760 or 1280 × 720 browser
content viewport, device pixel ratio 1 and the supported 4-sample
WebGL 2 renderer. Wait for **Building detail
preview ready**. **Begin with building preview** opts in. The usual
**Begin flight** button always starts the same flight with the original
buildings, including if the preview happens to be ready. An unsupported
screen, unavailable old scene owner, or an early original Begin never
silently activates the material later.

Use **V** to change views. That retires the preview for that flight.
Returning to Chase will not re-enable it. Reload the preview to make
a new explicit choice. A resizing/renderer change invalidates the
registered startup viewport, even if you resize to the other listed
size. Resize back does not reactivate the preview; reload instead. The
existing original buildings remain available.

## Evidence and limits

- [Matched flight art views and model roles](../../tools/art/ordinary-envelope-lab-v2/evidence/georgetown/)
  describe the experimental scene comparison; it is not a material survey.
- Runtime testing used Chromium/SwiftShader on a controlled desktop
  viewport. Do not infer graphics performance, full browser compatibility,
  actual architectural measurements, or default appearance elsewhere.
- The original launcher, scale, aircraft controls, standard flight model,
  world data and application attribution remain unchanged.

[Normal Vite native smoke summary](georgetown-neighborhood-facades/regular-native-summary.json).
The actual unflagged flight loaded neither preview module and submitted
signed old position/index words after the trusted Start. The actual
flagged flight submitted the proposed wall lane; all view changes and
Chase return left it retired. Three separate detached-build checks cover
ordinary Start at maximum readiness, unsupported display, and source
retirement on a real resize. Those cases do not establish other device
support or performance. A [paired desktop test](georgetown-neighborhood-facades/dual-viewport-native-summary.json)
verified both exact startup sizes with a real pointer Start and signed
original restoration after view change or resize. The additional ready
1280 × 720 check used regular **Begin flight** and confirmed it still
selects the untouched original draw. The art is unchanged. This change does not publish a hosted build.
