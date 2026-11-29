# Reproduce the visible road paint gate

After `npm ci`, build a private copy of the real game and exercise the ordinary player UI:

```sh
python3 tools/qa/mapped-crossings/prepare.py /tmp/empty-pei-crossing-gpu
# Requires Python Playwright, Pillow, NumPy and a working Chromium, with WebGL2 and 4x-MSAA.
# Set PEI_CHROME if Chromium is not on PATH. PEI_PORT overrides the loopback port.
python3 /tmp/empty-pei-crossing-gpu/qa/capture.py
python3 tools/qa/mapped-crossings/score.py /tmp/empty-pei-crossing-gpu/native
```

The query contains only the normal `departure` parameter; no QA feature, detached camera or altered game physics is used. The first readback is the untreated normal Three.js frame. A same-tick copied-only hook then compares the result against the original physical road material and two opposite diagnostic colours, without changing scene ordering or writing the source checkout. Normal controls advance the aircraft through the samples. The region-specific keyboard turns in Summerside and Hunter River only steer the actual aircraft. Normal vs stock must have the same draw membership, draw/triangle counts and alpha. The scorer rebuilds each accepted square’s elevation from its own real six-vertex road panel, independently projects its corners into the captured camera and forbids exterior changes. The projected union is a conservative bounding gate; the actually rendered, depth-tested pink-vs-green material mask is the tighter owner gate.

The [sealed original run](native-receipt.json) records compressed and decoded frame hashes, camera matrices, actual controls/times and guarded counts. GPU timing and exact colours may vary across browser/driver builds, so compare the in-run same-frame pair, not one renderer’s RGB against a different renderer. No public aerial photographs are distributed.
