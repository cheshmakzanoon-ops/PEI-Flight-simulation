# O’Leary: stock roof visibility witness

This detached replay marks two already registered flat roof shapes in
the current simulator. It never replaces geometry, imports a survey or
changes the actual player. It leaves the existing authored station and
compound roof active. The painted roles are diagnostic colors only.

The only permitted shapes are q20213 rows 124 and 180, exact live
stock geometry and protected indexed variant as in the
[first real frame](../../../docs/qa/regional-roof-screen/oleary-first-view.json).
The two apertures are genuine neutral Standard Chase, 1200 × 760 native
four-sample MSAA, first normal frame at 18 and 22 simulator seconds
within 0.14 seconds. Use a true Dispatch Begin; no simulated controls,
camera posing, time override or center shifts. Reject source changes,
lost queue roles, nonidentical restore/alpha and any unmatched marker.

The first environment's wall cap and subsequent restart interrupted
the second image. Neither changes the fixed test. Retain a partial
result as partial. The replay does not contain, fetch or authorize any
new LiDAR body or drawing.

```sh
python tools/qa/oleary-stock-native/prepare.py /tmp/oleary-stock-replay
cd /tmp/oleary-stock-replay
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4836
# Separately, from the same detached directory:
PEI_CHROME=/path/to/chromium python qa/capture.py 4836 raw
```

Use the pinned Node dependencies, Chromium, Python with Playwright,
NumPy, and Pillow. On command-emulated WebGL let the host test run
longer than its 22 *simulated* seconds. The code stores the two actual
background frames with sparse lossless diagnostic differences
and itemized source/queue proof. No renderer benchmark or user FPS is
inferred.


To verify the archived paired stock pixel counts without opening
Chromium, run from the project root:

```sh
python tools/qa/oleary-stock-native/capsule.py check docs/qa/regional-roof-screen
```

The compact archive carries original-size context and full-viewport
sparse differences. It does not reconstruct the unchanged full-screen
background.
