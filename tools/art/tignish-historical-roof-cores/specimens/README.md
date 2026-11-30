# Tignish historical roof interiors (detached local specimens)

This package makes three real, separately loadable Three.js roof forms. It is **not** a whole-roof reconstruction, placement, current survey, facade, terrain update, native flight result or approval to edit the player. It does not alter the signed stock Tignish ridge, church, enrolled wall cohort, roads, trees, neighboring houses or their physical data. There is no combined site scene, tree, eave, end-wall, material/paint survey, new opening, location anchor or altitude model.

| Signed old q22301 ordinal | Bounded, relative roof model | Horizontal specimen |
| --- | --- | --- |
| /48 | Two historically supported slopes | 87.5 m² (66.0% of old plan) |
| /354 | Two historically supported slopes | 70.0 m² (70.7% of old plan) |
| /371 | Two historically supported slopes | 36.0 m² (58.8% of old plan) |
| /262 | Historical pitch pass; **geometry extent HOLD** | 431 valid individual cells, no complete two-sided rectangle at the original ridge and centre: two mandatory cells exceed the 0.40 m XY witness bound (0.440804 m) |
| /90, /237, /573 | Earlier **historical height HOLD** | No alternate shape, repeat or asset |

The qualifying plans use a fixed 0.50m grid, true closed polygon distances, nine-point raw historical XY witness bounds and exact separate within-rectangle author/held support. Continuous maximum nearest historical eligible-return distances are ≤0.500m across the accepted plates (the registered analytic bound is <.577m). This is a proximity bound, **not** a new vertical accuracy estimate. Vertical data were not reopened. North/South/East/West or absolute elevation and cross-house vertical differences are deliberately unassigned in all models. Each own modeled ridge at X=0 supplies its own Y=0.

Sources: exact signed Q718 public game atlas, two internally pinned official NRCan 2020 CanElevation COPC byte streams, the pre-existing fixed raw spatial historical pitch study (including its three rejected heights), and original relative-gradient receipt. Copying source points, polygons, whole tile, elevations, or reference photos into assets is expressly excluded. The detached files contain only synthesized sampled model planes and minimal signed provenance, not reference pixels or joint basemap. See `CORE-PRELOCK.md`, `CORE-SUPPORT.json`, `EXTENT-262-NEGATIVE.json`, `EXTENT-262-DIAGNOSIS.json` and `METROLOGY.json` for limitations and evidence.

`historical-roof-core.ts` exports `makeTignishHistoricalRoofCore(ordinal)`. Nonqualifying IDs return `undefined`. Factory and independent GLB exports use only 2 upward role planes per roof (8 vertices, 4 triangles), sharing only their own bit-exact ridge positions. Each roof has its own untextured neutral matte. Material is a lab aid, not an observed color. Both ends of every plane remain visibly open. X/Z are relative chart axes and all returned Three transforms are identity. Never treat the specimens as adjacent objects or place them via an old source shape. The GLBs use no textures or external resources.

## Reproduce without graphics

Use the locked project Three/TypeScript dependencies, with `node_modules` linked or installed in this artifact. A no-data asset replay needs only the portable source and prior signed support receipt:
```sh
node --experimental-transform-types --test historical-roof-core.test.mjs
./node_modules/.bin/tsc -p tsconfig.json
python -B -m unittest test_support.py
R=$(mktemp -d)
python -B make_profiles.py "$R/profiles.generated.ts"
cmp "$R/profiles.generated.ts" profiles.generated.ts
for id in 48 354 371; do
  node --experimental-transform-types export_glb.mjs "$id" "$R/$id.glb"
  cmp "$R/$id.glb" "models/tignish-$id-historical-roof-core.glb"
done
node --experimental-transform-types metrology.mjs > "$R/metrics.json"
cmp "$R/metrics.json" METROLOGY.json
```

For independent source support replay, install NumPy, SciPy, laspy 2.6.1 with lazrs on compatible Python, plus GDAL command-line transforms and libGEOS C. Point `EXACT_OLD_PLAYER` to pinned Q718 public stock including its existing signed building atlas and `LOCAL_PINNED_COPC` to the two exact local historical files. The script checks all prior bytes before inspecting the already acquired files, queries only local buckets, and selectively decompresses XY/return/classification/flags/source-ID lanes, not the point-Z lane. No input file is written.
```sh
python -B support.py "$LOCAL_PINNED_COPC" "$EXACT_OLD_PLAYER" "$R/support.json"
cmp "$R/support.json" CORE-SUPPORT.json
python -B explain_262.py "$EXACT_OLD_PLAYER" "$R/no-density-upper.json"
cmp "$R/no-density-upper.json" EXTENT-262-NEGATIVE.json
python -B witness_262.py "$EXACT_OLD_PLAYER" "$LOCAL_PINNED_COPC" "$R/no-eligible-strip.json"
cmp "$R/no-eligible-strip.json" EXTENT-262-DIAGNOSIS.json
```
