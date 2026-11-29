# North Cape visitor centre: surveyed interior roof planes

The simulator's current mapped building gives this centre a flat roof.
Two independent lines from the Prince Edward Island 2020 airborne survey
show that portions of that roof are in fact pitched. This package adds
georeferenced modeling references; it does **not** replace the live
building or use any source photograph.

## Measured coverage

The existing exact q2232/2 footprint is the plan identity, not evidence
for eaves, wall openings or parts hidden from the air. We keep eligible
first building returns at least 0.80 m inside its fourteen signed vertices.
Duplicate raw horizontal coordinates and shared GPS pulses are removed
before the two source-line groups are sealed. Line 30411 supplied
4,179 eligible author returns. No Z was decoded to select line 30511,
whose 3,662 disjoint pulses were held. Fits were frozen before evaluating
the latter, and the exact support cells were not expanded using hold data.

| Interior region | Pitch | Test returns | p90 absolute error | Old numeric flat p90 |
| --- | ---: | ---: | ---: | ---: |
| 1 | 17.77° | 397 | 0.081 m | 2.429 m |
| 2 | 18.03° | 417 | 0.045 m | 2.280 m |
| 3 | 18.20° | 321 | 0.058 m | 2.663 m |
| 4 | 17.82° | 252 | 0.028 m | 2.611 m |
| 5 | 18.06° | 263 | 0.067 m | 2.754 m |
| 6 | 18.19° | 159 | 0.050 m | 2.297 m |
| 7 | 18.18° | 120 | 0.060 m | 2.594 m |
| 8 | 18.55° | 146 | 0.075 m | 2.919 m |

These are eight independently tested **regions**, not an asserted total
number of physical facets. All are from one 2020 acquisition campaign,
not a current condition report. The horizontal authority is EPSG:2961.
The WKT in this object does not declare a vertical CRS; no engine offset
is assigned. The old numeric flat grid height (13.52614) is provided as a
visual-model comparator, not a cross-datum physical assessment. Even
allowing the best constant height to be chosen separately from the held
data for each region, a flat plane needs a 90% error bound of
0.381–1.128 m; the fitted slopes need just 0.028–0.081 m. That
comparison is insensitive to a constant elevation datum offset.

[interior-geometry.ts](interior-geometry.ts) reads the 299 small source
support polygons as 1,028 upward Three.js triangles. Their convex areas
are derived from the accepted training XY returns in their own cells;
they cover 79.44 m² without overlap. Gaps remain intentionally open,
including where the roof returns were insufficient. Do not use the
surface as a closed shell, collision geometry, extrapolation to a ridge
join, or an absolute grade/seat in the game. Published measurements
include neither raw point-cloud returns nor source imagery.

## Provenance and reproducibility

[NRCan CanElevation point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947).
Contains information licensed under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
[Exact source object](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_324000_779000.copc.laz)
ETag `98c1702239f31e93b2b6865ef8b5c2f9`, 3,313,261 bytes,
SHA-256 `47fc9ad84a584462ec8eef7f332e4e0aabd687f360fc23bc3049db571c4bf96d`.
The signed row already ships in the scenery atlas. The
[existing frontage study](../../art/north-cape-visitor/README.md)
distinguishes identity, scene exposure and what the imagery does not
establish.

From the repo root, use GDAL's `gdaltransform`, Python with NumPy, SciPy,
laspy 2.7 and lazrs 0.8, Node 24 and the project's Three.js. Save the
official COPC as `/tmp/nc-source.copc.laz` or substitute its path.

```sh
P=tools/geodata/north-cape-visitor-roof
W=$(mktemp -d)
COPC=/tmp/nc-source.copc.laz
python "$P/partition-nc.py" --repo . --copc "$COPC" --out "$W/eligible-no-z.json"
python "$P/partition-nc.py" --repo . --copc "$COPC" --out "$W/author.npz" --z author
OPENBLAS_NUM_THREADS=1 python "$P/fit-author.py" "$W/author.npz" "$W/author-planes.json"
cmp "$W/author-planes.json" "$P/author-planes.json"
python "$P/partition-nc.py" --repo . --copc "$COPC" --out "$W/held.npz" --z held
python "$P/score-held.py" "$W/author-planes.json" "$W/held.npz" "$W/held-evaluation.json"
python "$P/export-interior-surface.py" "$W/author.npz" "$W/author-planes.json" \
  "$W/held-evaluation.json" "$W/interior-support.json"
node --experimental-strip-types --test "$P/interior-geometry.test.ts"
```

Numerical libraries may differ in their last-bit coefficients. A replay
that does not match the exact frozen author receipt must report its
numerical environment rather than silently interchange the held model.
