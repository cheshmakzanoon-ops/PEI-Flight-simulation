# Detached road-corner continuity study

The flight renderer emits a butt-ended ribbon for each signed source chord.
At a bend the inner strips overlap, but the outer edges can leave a triangle
of terrain showing through between two chords of the *same* existing road.
This tool measures that shape without claiming all such gaps are visible
from a flight camera, or that each site needs more real-world pavement.

**Not in the simulator.** No external maps, photos, paving geometry, terrain,
lane markings, flight controls, road widths, or original world data are
changed. The comparison uses a flat, synthetic grade and the original
Three.js road emitter and base ribbon shader without the flight pavement
textures, landside cut, shadows or overlays. Authored join artwork fills
only the original open outer triangle, with the same two Float32 outer
edge points and the same paved class and signed edge coordinate. It is not
an engineered intersection, property-access model, or measured road design.

## What changed in the visual test

[Original and joined corners at 1×](evidence/two-near-corners-1x.png).
This image shows the exact Charlottetown and O’Leary corners under test.
It is not a screenshot from playable flight: background, grade and lights
are deliberate stand-ins so the geometry difference is easy to judge.

The real CPU road emitter reproduced 39 uncovered eligible corners:
27 around Charlottetown, four around Kensington, five around Souris, and
three around O’Leary. The outlined geometry touches the original ends
exactly. A detached 4× multisample WebGL test checked one corner per town
from both close and longer-range cameras. Repeat and restore pixels were
identical, alpha stayed fixed, and the only changes were in the projected
triangle plus a one-pixel raster tolerance. [Results](evidence/visual-cases.json) and [independent raster check](evidence/independent-native.json).

The original O’Leary route does not bring the tested bend into a useful
view. The ordinary Souris waterfront route was the best next candidate
in the [offline camera estimate](evidence/dry-geometry-index.json), but
no native route pixels were measured for the street change.

## Replay

With the pinned player dependencies installed and Node 24:

    python -m unittest -v
    node --experimental-strip-types --test bevel.test.mjs
    bash replay.sh /path/to/player /path/to/new-output-directory

The output directory must not exist. The script authenticates the stock
road emitter and signed data and builds a local standalone viewer.
With Python, Playwright, NumPy, Pillow and the pinned local Chromium
under `CHROMIUM_EXECUTABLE`, reproduce the local WebGL comparison:

    python bench.py --dist /path/to/new-output-directory/lab/dist /path/to/new-images
    python verify-evidence.py /path/to/new-images

The decoder pins the uncompressed existing road product. Its projected
tests do not select bridge/grade symbols or assert land, surface color,
actual material visibility or a sidewalk. The cross-road signed attributes,
same tile, quantization, CPU receiver geometry and original emitted boundary
are tested independently of the first geometric shortlist. Only corners
that remain entirely uncovered in the planar conservative projection are
prepared for this detached visual check. Do not use this as a live admission
list. Ground receiver, special-case route/park ownership, signed original
road lots/peers, absence of live overlay conflict, engine costs and two
actual low-flight views all need separate tests before enabling a join.
