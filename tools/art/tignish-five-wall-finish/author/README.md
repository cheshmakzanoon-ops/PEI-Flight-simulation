# Tignish five-wall detached weathered-lap study

This is a separate authored shader for an **exact** 25-quadrangle subset of the originally authenticated q22301 owner, not a scenery option, model, paint map, building survey or game edit. It is not tied to the separate 2020 roof modelling work. Roles /48, /237, /262, /354 and /573 are the only original walls it may touch; /90, /371, all roofs, q221232 whole (including the existing published ridge and church), terrain, canopy, aircraft and the rest of the scene remain original. No extra draw, vertex carrier, texture, geometry, openings, changes to scale or placement.

Original street-scale windows read as broad repeated blue rectangles. The candidate uses the existing graphic sash centres and the old wall chart to add a shallower paired inset with small lower sill, lighter domestic casing, darker recess and quieter interior. It retains old opening count/anchors, never adds a door/floor, and deliberately does not pretend to know the existing properties' openings or siding. Calm aged timber-like/vinyl-like horizontal detail has 0.184–0.244m lapped courses aligned to the original stock cap, a muted original palette per house, broad continuous world-anchored corner-consistent weathering and soft toe-relative dirt. Its derivative-integrated courses disappear as footprint grows, leaving the mass and glazing/recess hierarchy. On very oblique/shallow faces the finish fades back towards original, never introducing high-frequency noise. The original ambient/direct scalar, bright-face/Sun convention, fog and exposure/tone remain literal; narrow reveal shading only uses the original extant coefficient. No claim of true wood grain, observed cladding, new reflections, accurate lighting or a whole-neighbourhood material signal.

## Exact shader contract

`tignish-aged-walls.ts` exports `exactTignishArtSources(stockSources, studyProof, 'unexpanded-three')` for a validated exact original r187 shader pair and previously pinned stock lane/owner packet. It only returns GLSL strings (or refuses), never binds a geometry, material, texture, camera, or runtime. The separate offline build path accepts only the exact archived linked stock pair, not speculative source. It provides one **float** uniform `tignishFinishGain` (finite 0 or 1 to be supplied by future isolated renderer owner) and paired **flat int** `tignishFinishRole`. Assignments are exact unchanged nonindexed gl_VertexID face ranges, not per-vertex feature data. At zero the original color path is explicit. The original opposed `tignishOldMode` shader is separate. Future neutral/active/old-role/restore rendering is not included or authorized here. See `ART-PRELOCK.md` for anchors, both exact authentic windows and actual independent scope of any new review.

The compiler output restores the original raw stock strings exactly by removing the five new inserted blocks. A CPU shaderc grammar compile of the actual archived expanded source and candidate compiles all four stages in an identical offline adaptation (ES300 label to ES310 for SPIR-V and rename of the same unused old Three.js average() helper required by that target). Neither transform is in the Three source or a sanctioned runtime shader; this is not a WebGL link, screen output or exposure check. The deliberately reserved keyword canary must fail.

## Real-eye numeric forecast, not a render

`NUMERIC-FORECAST.json` uses the prior original-only signed camera/masks/pure wall ownership, nearest wholly nominated old triangle's perspective attributes and approximate quad derivatives to evaluate the old/new color equations on the same existing viewpoints. It cannot see actual new GPU colors or quality. The analytic old replay's per-role P90 max RGB error is 1–2 codes before any new shader use. Candidate source forecast predicts 824 and 1,136 strong pixels total, every fixed role at least 67, peak 34 RGB codes and per-role average absolute Rec.709 luma change ≤13. The structural rather than uniform-hue criterion and 1× optics remain untested; apparent particle/brightness changes remain disqualifiers. These numbers are only potential at fixed physical roles; they are not fresh observed contrast. There is no candidate image in this package, and neither the previous native permit nor past receipt can authorize a new one.

## No-render reproduction

Use the same project's locked Three/TypeScript node_modules, Python/NumPy/Pillow for optional CPU forecasts, and libshaderc for the grammar check:
```sh
R=$(mktemp -d)
node --experimental-transform-types --test art.test.mjs
./node_modules/.bin/tsc -p tsconfig.json
node emit-pin.mjs "$R/wall-pins.generated.ts"
cmp "$R/wall-pins.generated.ts" wall-pins.generated.ts
node --experimental-transform-types compile.mjs "$R/compiled"
diff -r "$R/compiled" compiled
python -B parse_shaders.py > "$R/offline-shaderc.json"
cmp "$R/offline-shaderc.json" OFFLINE-SHADERC.json
```
With the exact old local flight-evidence stage (not a substituted scene) as `OLD_OBSERVER`, replay source and arithmetic without copying old PNGs, running the game or using graphics:
```sh
mkdir "$R/old"
node --experimental-transform-types source-emitter.mjs "$OLD_OBSERVER" "$R/old"
diff -r "$R/old" inputs
python -B forecast.py "$OLD_OBSERVER" > "$R/forecast.json"
cmp "$R/forecast.json" NUMERIC-FORECAST.json
```
