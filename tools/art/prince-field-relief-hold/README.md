# Prince County field relief, q10-14: a rejected terrain revision

**The simulator still uses its original ground here.** The model substantially lowered the old error on a 3.13-hectare patch, but it did not meet the historical accuracy promised before testing: the 90th-percentile absolute error was **0.427 m**, above the **0.350 m** ceiling. No candidate was installed, compared in a player render, or used for flight contact. This directory is an offline research fixture, outside the runtime and public asset pipeline.

## Why this field was examined

The existing **Prince County mapped farmland** departure can reach this patch near 46.32914° N, 63.62029° W under ordinary flight controls. Initial passive passes at other sites had either insufficient area or repeated already-measured ground. A separate, controlled and preregistered flight established a clear view at 131.99 and 134.99 simulated seconds. The simulator really advanced the pilot, world and camera; intermediate displays were sampled rather than drawing every transit frame. In the two full **stock-only** exposures, 7,183 and 41,404 visible pixels belonged to the eleven registered original ground cells, with no marked pixel outside them. This is coverage evidence, not a before/after picture.

The eleven cell rectangles occupy 31,316.85 **projected simulator** square metres. All three proposed meshes have 3,389 vertices, 6,754 triangles and the 22 unsplit original outer edges. Neither this nominal area nor its historically lowered subarea measures a cadastral parcel or new playable coverage.

## Three frozen constructions

| Geometry | Change from predecessor | Result |
| --- | --- | --- |
| **V1** | Piecewise-linear interpolation through 2,082 permitted original bare-earth grid samples, blended to the old native triangles across a 2–12 m inside rim. Full-weight ground was not amplified. | **Rejected:** 19 transition triangles (88.97 m²) exceeded the 0.45 m/m slope limit. Maximum 0.482886 m/m. |
| **V2** | Project just the admitted transition heights into a fixed 32-sided slope constraint. Fourteen heights moved, by at most 5.64 cm; the full-strength terrain and original boundary stayed unchanged. | Slopes passed (0.44900013 m/m rounded upward), but one original diagonal crossed a tiny rounded triangle sliver. The true closed 2 m rim error reached 2.267896 μm, above 2 μm, despite every rim vertex passing its own test. **Rejected.** |
| **V3** | Move only two registered zero-weight knots about 5.9565 mm along their original stock diagonal using the predeclared Float32 lattice rule. Recompute their original affine heights and UVs; preserve all normals, topology, all other coordinates and the entire fully weighted fit. | Geometry passed: continuous 2 m rim maximum 1.921472 μm and all slopes ≤0.45 m/m. The independent held ground comparison nevertheless **rejected** this version. |

The best connected lowering of more than 0.60 m is 20,789.45 m² including transitions in V3. About 15,423.72 m² qualifies using only triangles with three fully weighted corners. These are properties of the **proposal relative to the old game**, not evidence that it is accurate. On the one-shot source check the stock and V3 errors were 2.8192 and 0.4275 m at the 90th percentile (84.84% reduction). Median signed error +0.0593 m and improvement in all eleven parent groups do not override the absolute error ceiling. The registered later candidate-flight test was not run. See the [separate blinded decision and methodology](../../../docs/qa/prince-field-blind-hold/README.md).

## Reproduce the geometry, without the survey or network

From this directory, with Python 3:

```sh
python3 -B verify.py
python3 -B verify-collar.py
python3 -B verify.py --extract fresh-output
```

The optional `--extract` destination must be empty. It writes all seven little-endian channels, byte-for-byte, for each of the three versions: **local position, normal, UV, triangle indices, original-parent triples, original rim addresses and weights**. The same topology is stored once; small in-place byte replacements in `geometry.json` recover each predecessor from the gzip archive. SHA-256 is checked before materialization. The first test re-evaluates every face slope, original-edge membership, topology, the 14 adjusted heights and two representation knots.

The second test splits each candidate triangle against **both original stock planes**. It maximizes the affine height difference over the closed 2 m capsules around all original edges using rectangle intersections, circle-edge intersections and circle extrema. This is a continuous calculation, not a vertex-only tolerance. A triangle that touches the collar may extend outside it: V3 reaches 2.017405 μm on such a portion **beyond 2 m**, which is not the scoped collar maximum.

`verify-area.py` additionally clips actual old/new triangle pairs at 0.60 m, unions the projected polygons and checks connectivity for all/full-weight terrain. It requires NumPy and GDAL/OGR built with GEOS. Different GEOS versions can vary in sub-square-centimetre slivers; no such tolerance is used to relax the source or geometry decisions.

## Data provenance and limits

The 16 m [Canadian elevation mosaic](https://open.canada.ca/data/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b) nominated the region. The author fit used the **separate named [PEI 2020 1 m bare-earth DTM](https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-dtm.tif)**, documented in the [project-product catalogue](https://open.canada.ca/data/dataset/957782bf-847c-4644-a757-e383c0057995). The held class-2 single returns came from a physically separate set of meter cells in the same historical survey campaign. That is a source-consistency check, not a second acquisition or a survey of the current farm. All stock references in `stock-shell.json` are game geometry, not held XYZ. This fixture does **not** include point-cloud records, author samples, a survey raster, withheld-window coordinates, satellite images, or a paint/soil change. Contains derived information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
