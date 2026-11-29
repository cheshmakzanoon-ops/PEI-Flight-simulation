# Montague former Town Hall: north-facing flight scout

**Two real stock frames, no new departure installed.** A separate, private
starting point north of Montague was tested to show the **three former
fire-truck bays** on the original modeled Hall at 567 Main Street
(`q103301/232`). Each frame was taken after a real Begin flight click,
without input, time, camera, existing scenery or rendering interventions.
The former augmentation at 571 Main is not part of this test. Neither old
Montague departure changes. This is game sightseeing, not navigation or
obstacle safety guidance.

[Unaltered original game frames and native crops](native-views.jpg)
show all three distinct bays near the centre in both captures.

| Fixed travel window (m) | Actual travel (m) | Aircraft above local game terrain (m) |
|---|---:|---:|
| 319–327 | 322.7160 | 70.3168 |
| 376–384 | 377.1997 | 68.6009 |

The original non-indexed q103301 tile really submitted in both frames with
1,935 Hall and 3,657 Croft vertices on its unchanged shader families. Both
1080 × 700 views were 4× MSAA with 163 draws and 315,774 submitted triangles
across the whole scene, 11 ready building tiles, no build/console errors,
and no Montague foundation override. The [native receipt](native-receipt.json)
pins the exact transport, camera matrices, draw counters and raw PNGs.
No hardware frame rate or photoreal town claim is supported by these data.

Independently reprojecting the original rows at both actual camera matrices
with conservative original obstruction proxies yields [126,113,93] and
[217,213,165] candidate sample centers on the three respective panes. These
are **CPU counts**, not native pane pixel attribution. The three old ranges
are `[18591,18597)`, `[18699,18705)` and `[18807,18813)`; all six exact
triangles are from the lower .29 m recessed bays. Publishing a player
route is separate and would require a live ready/fallback guard plus
qualified native observed pixels and exact restoration.

## Separate southeastern screen: do not advance the verandah

A [prospectively fixed independent southeast grid](SE-PRELOCK.md) screened
216 courses to look into the 571 Main verandah without tree removal. Of
these, 116 sites yielded 2,197 poses that passed the initial CPU geometry
gate. [None remained](SE-CPU-RESULT.json) after applying both original
seeded 2,965-card canopy-state proxy models, so no native southeast test
or paint was attempted. Treat the deliberately whole-opaque tree card
envelopes as a conservative screen, not a theorem about native leaf alpha.
This is not a retry of [the withheld original southern sightline](../montague-south-stock-scout).

## Replay

Use a temporary locked dependency copy of `881b70b4eab05efaedc9d1b6fbbe9fbe7232d3cd`.
Apply [the read-only native overlay](native-overlay.patch) in it,
then `npm run build`. As the overlay disables duplicate static data copying,
link the scratch distribution's `art`, `world` and `wing.svg` to
`../public` before running [capture.py](capture.py), using an installed
Python Playwright and Chromium headless shell. Use the exact windows in
[PRELOCK.json](PRELOCK.json). The native capture receipt records actual
positions; the precise first delivery frame can vary.

```sh
python /absolute/path/to/capture.py --dist ./dist --chromium /path/to/chrome-headless-shell --out /tmp/hall-bays-native
node --no-warnings --experimental-transform-types /absolute/path/to/emit-stock.mjs /path/to/stock /path/to/PRELOCK.json none > /tmp/hall-source.json
python /absolute/path/to/hall-bays-exact-occlusion.py /tmp/hall-source.json /tmp/hall-bays-native/receipt.json
node --no-warnings --experimental-transform-types /absolute/path/to/scan-southeast-stock.mjs /path/to/stock > /tmp/se-forecast.json
python /absolute/path/to/score-southeast-caps.py /tmp/se-forecast.json
```

The CPU Python tools use NumPy; geographic inputs come from the existing
atlas. `forecast.mts` is the prior isolated route-selection model. It
does not substitute for the pixel crop or future all-samples native proof.
