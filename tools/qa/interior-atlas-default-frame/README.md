# Isolate an auxiliary Three.js atlas from the main frame

This is a test-only WebGL tool for the proposed contour-preserving
woodland work. It does not install a second renderer, new branch artwork
or a change to flight or scenery. There is no production integration.

Three r187 rounds physical rectangles when calling `setViewport` or
`setScissor`, but floors them when rebinding the default render target.
A naïve render-to-atlas switch can therefore shift the stock viewport
and scissor by one physical pixel at a 1.5× renderer ratio, even though
the saved logical sizes are identical. The default frame already
present in the buffer is not modified merely by switching targets;
the changed raster state would affect subsequent draws.

The [real WebGL receipt](native.json) records both effects: a naïve
switch and three exact guarded rollbacks. The test reads the native
viewport and scissor and verifies the complete 360 × 234 default RGBA
buffer before and after both a successful detached draw and a
deliberate exception. The three registered cases retain rounded,
floored, and mixed raster rectangles. On the private 64 × 64 target,
a real foreground triangle pair hides a more distant layer, which is
visible beside it. The auxiliary exterior is clear. These are
SwiftShader results, not performance data.

`AtlasPublish` only grants reads for the exact source epoch, frame and
caller-supplied camera key of a completed producer. A future use must
derive the camera key from the actual projection, view and raster
dimensions, not a mutable camera name. Stale, rejected, foreign or
partially written data never replaces the ordinary appearance. The
helper is for a controlled auxiliary draw, not arbitrary code that
can bind and overwrite the stock canvas. It does not reverse lazy GPU
allocation or program compilation. The synchronous WebGL state
queries are useful for validation here; a production implementation
would still need a GPU-time/CPU-time budget and integration review.

From the repo root, after installing the locked dependencies:

```sh
t="$PWD/tools/qa/interior-atlas-default-frame"
r="$(mktemp -d)"
node --experimental-strip-types --test "$t/atlas-transaction.test.ts"
(cd "$t" && ../../../node_modules/.bin/tsc -p tsconfig.json)
(cd "$t" && ../../../node_modules/.bin/vite build --outDir "$r/build")
python -m http.server 4870 --bind 127.0.0.1 --directory "$r/build"
```

In another terminal use the same paths and a local WebGL 2 Chromium:

```sh
PEI_CHROME=/path/to/chrome-headless-shell python "$t/capture.py" 4870 "$r/receipt.json"
```

The driver allows only loopback pages. Exact raster state and pixels
must be unchanged within each comparison. Another GPU can legitimately
produce different whole-image digests.
