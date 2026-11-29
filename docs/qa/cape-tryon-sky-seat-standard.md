# Cape Tryon cliff openings in ordinary Chase flight

The existing 55-triangle [background repair](cape-tryon-sky-seat.md) can now fill small false-sky openings below the sandstone while flying the **Cape Tryon Coast** departure in Standard scenery. The strips are drawn behind the already signed terrain and shoreline. They are not additional land or a new near rock face. No terrain heights, collision, flight physics, photographs or textures change.

The patch is eligible only in the Cape Tryon departure’s Chase view while flying or paused, after the existing atlas, exact terrain geometry, shaders and native four-sample framebuffer checks succeed. Dispatch and different camera modes do not submit it. Unrecognized modes and incompatible studies retain the original view. Add `stockCapeTryonSkySeat` for the old image without changing the selected sandstone, terrain, regional options or departure. The earlier explicit sky study remains available; the alternate water study still takes precedence.

## Actual flight and native comparison

A real click on **Begin flight** launched the same neutral controls in both samples. The first completed moving Chase paint establishes the distance origin, not the exact formal start coordinate. The fixture records the first completed paint above each of the frozen 160 m and 320 m thresholds. It does not move the camera, switch routes, force terrain, change the weather or replay a studio pose. At each sampled frame it takes the completed product image, then compares two signed sky palettes on the same settled camera with and without the local stripes; a final stock pass verifies rollback.

| Threshold | Captured travel from first Chase paint | Strong changed pixels | Formerly pure-sky pixels repaired |
| --- | ---: | ---: | ---: |
| 160 m | 161.074 m | 55 | 25 |
| 320 m | 325.087 m | 160 | 97 |

Both 860×580 device-pixel frames matched the actual candidate redraw byte for byte. Neither changed the alpha or any fully occupied foreground pixel; neither introduced additional sky. Stock redrew identically. The independent signed-mask replay attributed all 55 and 160 strong changes to reduced background coverage inside the exact projected triangles. The separate stock-veto, water-option and distant Charlottetown motion controls showed no candidate draw. The live repair added one draw and 55 triangles to each sampled scene. These are local WebGL2/SwiftShader scene facts, not a claim about device frame rate, total cliff survey accuracy or island-wide detail. Some smaller openings remain.

![Original at left, repaired at right. Initial replay at the same 160 m and 320 m windows, cropped at native scale.](cape-tryon-sky-seat-standard.webp)

At 320 m, two thin white stretches along the coast shrink. The repair does not redraw the airplane, the beach or ordinary cliff colour.

## Replay

[Native comparison](../../tools/qa/cape-tryon-sky-seat-standard-native.py) uses Playwright, NumPy, Pillow and Chromium's SwiftShader WebGL2. It stages a temporary production build, changes only the diagnostic palette and captures behind the already-complete application frame, and writes untouched, stock, candidate, two-colour masks and rollback evidence outside the checkout. [Compiled flight control](../../tools/qa/cape-tryon-sky-seat-flight.py) checks actual program admission and rejects unsupported states in the ordinary unmodified build.

[Compiled receipt](../../tools/qa/cape-tryon-standard-proof/compiled-receipt.json) · [Independent signed replay](../../tools/qa/cape-tryon-standard-proof/independent-compiled-receipt.json) · [Recorded controls](../../tools/qa/cape-tryon-standard-proof/initial-control-review.json). The exact geometry and pre-set thresholds are alongside the receipts.

The [unmodified compiled-flight receipt](../../tools/qa/cape-tryon-standard-proof/compiled-product-lifecycle.json) also records one admitted program in the normal flight, none with the stock flag, and an injected shader refusal that retained the original view. Switching the normal flight to Cockpit retired the Chase overlay. The earlier explicit option still rendered.
