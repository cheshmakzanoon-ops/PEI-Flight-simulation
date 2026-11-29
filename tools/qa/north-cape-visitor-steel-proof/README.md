# North Cape roof finish: fixed flight evidence

This optional finish changes the color of the original visitor-centre
roof, not its silhouette. It does not change other buildings, ground,
flight controls or the original lighthouse.

The fixed case begins through the ordinary trusted HTML action, then
captures the first actual neutral Chase paints after 286, 345 and 610 m
of travel. It does not set the camera, aircraft, scene clock or sky.
Subsequent comparison renders reuse each actual scene's pose. They
exercise the original stock material, coated version, repeated coat,
zero-gain linked variant, old roof and wall coverage markers, and the
original lamp's opaque and translucent role markers. All comparisons
use the original sorted submission list. The zero-gain variant must
return the old color exactly. Pure wall samples and all signed lighthouse
samples must remain unchanged; mixed roof and wall edge samples still
need the authenticated old roof mask.

The [viewport scope](VIEWPORT-PRELOCK.md) and [requested end points](VIEWPORT-ENDPOINT-ADDENDUM.md)
are frozen independently of outcome. A failed link or changed source
can prevent a future optional draw but cannot rewind a submitted
framebuffer. This is neither a cross-device FPS measurement nor a measure
of a depicted coating's reflectivity.

## Reproduction

Use the project's Node 24 and Three r187, Python with Playwright, Pillow and
NumPy, and Chromium with SwiftShader. Output folders must be outside the
source checkout.

```sh
P=tools/qa/north-cape-visitor-steel-proof
W=$(mktemp -d)
B=/path/to/chromium
python "$P/check-moving.py" --checkout . --deps node_modules \
  --out "$W/normal" --chromium "$B" --size 1080x700 --dpr 1
python "$P/check-moving.py" --checkout . --deps node_modules \
  --out "$W/large" --chromium "$B" --size 1280x800 --dpr 1.5
npm run build
python "$P/check-compiled.py" --dist dist --out "$W/compiled" --chromium "$B"
python "$P/check-cold-query.py" --baseline /path/to/previous-main-build \
  --candidate dist --out "$W" --chromium "$B"
```

The late source fixture works in a temporary copy only; its baseline
and hook are reviewed separately to distinguish a genuine invalidated
input from an artificial phase assignment.

The [unmodified compiled controls](compiled-controls.json) keep stock on
early Begin and when the display path is unsupported, preserve the
lighthouse without a roof module on ordinary launch, and do not rearm
after a midflight resize. Leaving from either Dispatch or the Atlas uses
the usual foreign flight path without another roof request. The [cold
query parity](cold-query-replay.json) compared four rejected URLs against
the old build, not a fabricated stock state.

The [actual late ground owner](actual-late-lighthouse-owner-loss.json)
is a bit-identical replacement after the original update and just
before the normal paint. An earlier genuine frame submitted the roof
and both lighthouse roles. The late frame then submitted the original
visitor-centre material, neither optional lighthouse role, and the same
frame as the direct old control. It stayed on the original roof after a
further 45 m. The direct same-camera control has the same replacement
allocation. The test does not assert that the original old terrain
pointer was restored.

To regenerate the late fault in a copied project, not live:

```sh
python "$P/check-late-original-lighthouse.py" --checkout . --deps node_modules \
  --stage "$W/fault-build" --run --chromium "$B" --raw "$W/fault"
```
