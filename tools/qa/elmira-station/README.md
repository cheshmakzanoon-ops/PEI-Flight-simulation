# Elmira native flight gate

After `npm ci`, use Python Playwright, NumPy, Pillow and a Chromium build with WebGL 2. From the project checkout:

```sh
python3 tools/qa/elmira-station/prepare.py /tmp/empty-elmira-flight
python3 /tmp/empty-elmira-flight/qa/capture.py
python3 tools/qa/elmira-station/score.py /tmp/empty-elmira-flight/native
python3 tools/qa/elmira-station/plate.py /tmp/empty-elmira-flight/native /tmp/elmira-comparison.webp
```

`PEI_CHROME` selects a Chromium executable; `PEI_PORT` selects the loopback port. The original [receipt](native-receipt.json) was captured on a copied production build based on `9a55fb43cc2cb6b29fbf24cc21466ba19b95e983` with the Elmira changes. The normal URL contains only its actual departure; there is no scene-debug query or altered flight solver. A copied-only hook records real camera frames, and a separate fixed camera is clearly labelled. It deliberately delays the first small shingle download until the original station tile has made a native draw.

The diagnostic warms the original and marker geometries through actual Three r187 traversal before substituting any direct draw. Two opposite markers isolate each native geometry, and two other pairs mark the visible lower wall below 39.48 m. Stock, current, and restored role orders are checked. The stock reference omits exactly the one new upper draw. The independent scorer rehashes all raw frames, recalculates the screen bound from registered geometry, checks final colour outside both silhouettes and all alpha, and reports the lower differences instead of assuming that retessellation is pixel-invariant. Exact RGB depends on the graphics stack: use the within-run control, not cross-machine colour equivalence. The [public plate and measured limits](../../../docs/qa/elmira-station-flight.md) are the small published outputs; the full raw PNG files are generated locally.
