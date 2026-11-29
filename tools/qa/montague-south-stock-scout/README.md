# Montague southern approach: original flight sightline hold

A separate virtual Standard/Chase experiment at unchanged stock scenery and
flight dynamics. The planned player-facing departure was **not installed**.
The normal Montague River and optional Montague river bridge departures are
unchanged. Nothing here is aviation guidance or a new building treatment.

The [frozen proposal](PRELOCK.json) approached from 475 m south-southwest
at 45 m above the simulated starting ground. Its 90 Hz camera approximation
predicted line of sight through the southern verandah aperture at 571 Main
Street and projected the separate former Town Hall (567 Main) in-frame.
It did not account for real occlusion by the stock canopy. The Town Hall
faces north; only the rear/side and roof were sought from this direction.

[Three original-render clips and uncooked crops](flight-preview.jpg) show an
actual software-WebGL Standard flight started by clicking Begin flight.
The game used its own aircraft, physics, camera, streaming and lighting;
the test registered a scratch-only route and read the ordinary backbuffer.
No target material, scenery, mask, flight control or detail option changed.

| Frozen travel window (m) | Actual travel (m) | Aircraft above local game terrain (m) | Result |
|---|---:|---:|---|
| 300–308 | 304.463 | 47.67 | Verandah obscured by foreground canopy |
| 342–350 | 344.069 | 50.24 | Verandah not separable through canopy |
| 376–384 | 377.853 | 53.03 | Verandah still not separable |

At each cut the existing q103301 material/mesh actually submitted in the
same frame, with 1,935 family-47 Hall vertices and 3,657 family-48 residence
vertices in its unchanged geometry. These are counts of submitted geometry,
not per-surface visible pixels. All 11 requested building tiles were
resident and no console or page errors were observed. The actual wire index
and pack SHA-256, camera/aircraft positions and three original PNG hashes
are in the [receipt](receipt.json). The JPEG is a contact sheet, not raw PNG
evidence. Do not remove trees or relax the acceptance condition to pass this
route. A different, prospectively chosen tree-aware approach would require
a new result with full stock scenery.

## Replay

Use Node 22+, Chromium with software WebGL, Python Playwright and a temporary
copy of the exact stock tree at `0776a3685f737b97373a58d37af6f30f70f3e63b`.
Install the stock locked dependencies. To rerank the uninstrumented CPU
camera approximation from the directory with those dependencies:

```sh
node --experimental-strip-types /path/to/scout.mts /path/to/stock /tmp/south-envelope.json
```

The scout imports `three` from its own directory or an ancestor. In the
scratch copy, apply `read-only-scout.patch` using `git apply` and
`npm run build`. Link the scratch distribution's `art`, `world` and
`wing.svg` to the corresponding `../public` paths because the scratch
build avoids copying the static atlas. Then run:

```sh
python /path/to/capture.py --dist /path/to/stock/dist \
  --out /tmp/montague-south-stock --chromium /path/to/chrome-headless-shell
```

Exact first-admitted travel varies with native frame delivery; the
predeclared windows do not. No visual score or hardware FPS is inferred.
