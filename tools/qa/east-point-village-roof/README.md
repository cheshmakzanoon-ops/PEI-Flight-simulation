# Reproduce the East Point village roof comparison

The [public comparison](../../../docs/qa/east-point-village-roof.md) is based on the real **East Point · lighthouse pass** with no QA or scenery switch in the normal URL. The small [native receipt](native-receipt.json) records original/alternate/restore and two opposite marker pairs in three real moving Chase views. No source photo or remote runtime request is used.

From a checkout with `npm ci`, Node 24, Python with Playwright, Pillow and NumPy, and a WebGL 2 Chromium install:

```sh
python3 tools/qa/east-point-village-roof/prepare.py /tmp/empty-east-point-flight
python3 /tmp/empty-east-point-flight/qa/serve.py --port 4799
```

In a second terminal:

```sh
python3 /tmp/empty-east-point-flight/qa/capture.py http://127.0.0.1:4799 /tmp/empty-east-point-flight/native
python3 tools/qa/east-point-village-roof/score.py /tmp/empty-east-point-flight/native
python3 tools/qa/east-point-village-roof/independent-score.py /tmp/empty-east-point-flight/native .
python3 tools/qa/east-point-village-roof/plate.py /tmp/empty-east-point-flight/native /tmp/east-point-village-roof.webp
python3 tools/qa/east-point-village-roof/stock-legacy.py http://127.0.0.1:4799 /tmp/empty-east-point-flight/switches.json
```

Set `PEI_CHROME` to a Chromium executable if needed. Use an empty private directory and free port. Close the temporary server when done. The capture deliberately holds the optional module until all 11,988 original vertices have made a real draw. A copied-only observer recreates the old tile, checks all six arrays outside the changed row, warms the comparison geometries through normal Three.js r187 traversal, and substitutes the original/candidate/marker at that same original sorted submission. It leaves the ordinary flight state, camera, clock and other draw calls in place. No diagnostic enters the shipped application. Current/stock draws restore exactly in each pose; GPU-to-GPU code values may vary. Published crop enlargement is nearest-neighbour, not invented detail. The [original bounded shape evidence](../../../tools/geodata/east-point-village-roof/) is separate from these display tests.

The [independent scorer](independent-score.py) derives both historical and stock triangles afresh from the signed sources, projects the exact active faces with the native P/V matrices, and tests actual full pixel squares with no extra screen padding. It also traces five lower-facade rays at each of the 32 strongly differing pixels. In this [archived replay](independent-score.json), 160/160 met the same original vertical wall normal; maximum intersection shift was 0.1862 mm and interpolated UV disagreement below 0.000038. This checks the geometry but does not assert identical lower imagery.

The [native compatibility run](switches.json) covers six real Dispatch/flight arms: stock, switching to Standard, switching back, the earlier two-roof opt-in, fitted-wall opt-in, and refusing conflicting options. The two older previews submitted their own original pass; conflicting legacy options submitted exactly the original 11,988-vertex roof tile.
