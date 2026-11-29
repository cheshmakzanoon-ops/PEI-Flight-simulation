# Georgetown / two original Chase views

No survey, external footage, texture painting, weather feed or manual camera. The immutable fixture uses Three.js r187 and historical player commit `4051408d0325cea6bbad0d777b4b8504c279ee8d`. It does not alter the installed player. Read [the visual report](../../../docs/qa/georgetown-woodland-air/README.md) and the [original gate](protocol.md).

**Compact offline check** (Python 3, NumPy, Pillow): from the repo root,

```sh
t=tools/qa/georgetown-woodland-air
d=docs/qa/georgetown-woodland-air
python "$t/optical.py" check "$d"
```

The compressed file holds the *lossless signed full viewport differences* needed to replay the visible RGB scope, four-sample colour-pair coverage and the two unchanged control groups. The plate contains original-width crops, not synthetic outputs of the equations. Whole untouched stock images and equal restored/zero/repeat arms are hash-committed in the receipt; those full scenes are not duplicated in this capsule. The stock asset digest is verified on disk; the native lease also checked its original Texture pointer, local URL, dimensions and unchanged upload counters. That is not a readback of the GPU's internal texture bytes.

**Full native rerun** requires the project lockfile dependencies, Node 24, Python Playwright, NumPy, Pillow and a local WebGL2 Chromium with four samples. The preparation script reconstructs the exact stock domain from the existing terrain, land cover, generator/structure exclusions and original Q605 camera matrices; it compares the cropped roster certificate before emitting the isolated player. No new source body is fetched.

```sh
repo="$PWD"
python "$t/prepare.py" /tmp/pei-woodland-air-fixture
cd /tmp/pei-woodland-air-fixture
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4846
# Another terminal, from /tmp/pei-woodland-air-fixture:
PEI_CHROME=/path/to/chromium python qa/capture.py 4846 raw
python "$repo/tools/qa/georgetown-woodland-air/projected-envelope.py" raw stock-roster.json
python "$repo/tools/qa/georgetown-woodland-air/plate.py" raw comparison.webp
```

The original age/coverage, view and gates remain fixed. Each common-RAF pair uses the same original renderer traversal; only the admitted opaque material is substituted after sorting. Program, geometry, camera and live admitted stem properties are recorded in the same locked scope. Two polarity markers preserve original shader alpha. No color cue substitutes for a measured visible owner. The geometric replay reconstructs the actual original billboard basis, then clips cards against the fixed world edges and six homogeneous clip planes, with no screen padding. Independent results are included in the report directory. A new browser or GPU can legitimately produce different output; it is not a reason to widen scope.

The comparator is a match to the stock low-altitude `World` terrain mist, not the separate long-distance aerial-perspective model. The latter starts at 2.2 km, beyond this draw's ordinary forest range.
