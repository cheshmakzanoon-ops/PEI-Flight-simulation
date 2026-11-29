# Georgetown old-roof visibility test

A detached, source-pinned three.js r187 player instrument. The real game is never changed. Use the original registered Georgetown departure and default Chase camera, not a new site, hidden viewpoint or removed tree. The archived result is an intentional visibility failure, [not new scenery](../../../docs/qa/regional-roof-screen/georgetown-stock.md).

### Verify the compact recorded frame pair

Python 3, NumPy and Pillow are enough; no browser or point-cloud access is needed. From the project root:

```sh
d=docs/qa/regional-roof-screen
t=tools/qa/georgetown-stock-native
python "$t/capsule.py" check "$d" "$d/georgetown-stock-source.json"
```

The check uses the unscaled original pixels from the clean left panels in the lossless plate, along with all nonzero viewport diagnostic XOR samples. It verifies the observed covers against the literal ten original roof triangles of each building, the actual recorded camera, the two palettes and the MSAA-resolved full-pixel rectangles, with no screen padding. Unchanged full-screen pixels outside the two crops are not packaged. The native receipt retains their hashes.

### Run the real flight

Use the project's locked dependencies, Node 24, Python with Playwright, and Chromium with WebGL2 and 4× MSAA. The simulator itself is preserved at Q600; this verifier can be run from a newer checkout with the same pinned game assets.

```sh
python tools/qa/georgetown-stock-native/prepare.py /tmp/georgetown-stock-fixture
cd /tmp/georgetown-stock-fixture
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4843
# From the same fixture directory in another terminal:
PEI_CHROME=/path/to/chromium python qa/capture.py 4843 raw
```

A fresh run can differ slightly in captured simulation time. It requires a true Dispatch **Begin**, stock route only, matching local geometry/material owners and fixed 14/18-second gates. The final condition requires both targets in both frames. On the archived negative the scorer intentionally exits nonzero **after** storing both completed frames and the failure flag. A true renderer failure is not equivalent. Images and sample counts are local outputs, not a current reconstruction or air navigation advice.

To re-emit the original geometry independently from local registered assets:

```sh
node --experimental-transform-types tools/qa/georgetown-stock-native/emit.mjs "$PWD" browser > /tmp/georgetown-stock-source.json
```
