# Tignish | Covered façade sightline: historical canopy provenance

The three simulated crown cards found in the earlier /262 sightline
forecast are deterministic 12 m grid placements, not mapped trees.
They share one coarse tree-cover cell. The old delivered local height
layers offered no measured height or crown ratio for the three seeds.
All other original buildings and vegetation remain untouched.

The [historical area analysis](FINAL-HISTORIC-AREA.json) independently
samples the exact 2020 NRCan airborne point cloud in its declared
EPSG:2961 grid. It retains 26,976 non-withheld, non-synthetic,
non-overlap returns in a small registered rectangle. The relevant
sample has ground, building and **unclassified** returns, but no
remotely assigned vegetation classes. Quoted heights use the 95th
percentile of three or more unclassified first returns in a 1 m
cell above its locally supported historical ground. A nearest-eight
ground plane must be supported within 3 m with ≤0.30 m fit RMS.
Cells within 1.5 m of a classified building return are excluded.
This is conservative area support, not a reconstruction of a crown.

| Simulated obstruction rectangle | Ground/height-qualified cells | Eligible cells with returns ≥6 m above ground | Same count through fixed ±1 m grid shifts |
| --- | ---: | ---: | ---: |
| C0 | 22 | 7 | 7–10 |
| C1 | 32 | 3 | 0–5 |
| C2 | 63 | 15 | 12–17 |

In the machine report, groundQualified counts only the preliminary
8-ground-points-within-3m check. elevatedUnclassifiedValidCells means
an eligible height measurement, including low or negligible values;
it is not a count of tall cells or identified vegetation.

The tall returns justify retaining real or uncertain vegetation while
checking how the virtual crowns were placed. They do not date or identify
individual present-day trees or guarantee that a particular view is
blocked. C1 is sensitive to small horizontal shifts; the other two
regions have stronger historical elevated-return support. Different
ground models reuse the same raw source. The rectangle test is not a
precision line-of-sight analysis, viewport, gameplay result, or a
reason to remove vegetation. Independently, one tested façade
layout fell short of the earlier optical gate even without crowns.

## Narrow crossing check

The [crossing receipt](CROWN-262.json) reconstructs where the **simulated**
blocked rays pass through each card. The [comparison](HISTORIC-CROSSING-COMPARISON.json)
intersects the fixed 1 m source cells with those narrow coordinate boxes.
It compares historical first-return P95 above historical ground with
ray height above the separate simulated ground. No common absolute
vertical datum is assumed.

At nominal registration, the qualifying cells reach 8.18 m, 0.06 m and
0.03 m respectively; the modeled ray minima are 9.65 m, 4.16 m and
6.97 m. No qualifying cell reached those minima across the nine
predeclared grid shifts. Those are small samples: C0 qualifies
two of three intersecting cells, C1 one of one, C2 three of three at
nominal registration. This is limited evidence that the exact
procedural obstruction may be offset from the historical tall returns.
It is **not** proof of a clear sightline, a current tree census, or a
reason to delete the nearby vegetation. The existing flight forecast
remains unchanged.

## Replay and source

The [NRCan CanElevation LiDAR point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) are published under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
The raw [2020 COPC](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_321000_768000.copc.laz)
is not redistributed here. The exact SHA and field selection are in
QUALIFIED-CROP.json. With Python, NumPy, SciPy, laspy (COPC support)
and lazrs, use a scratch folder to run:

```sh
python qualified_crop.py /path/to/321000_768000.copc.laz
python measure_qualified.py
```

The committed gzip is the deterministic derived 1 m summary grid,
not the point cloud. The separate [simulator audit](simulator/) documents
how to replay the virtual source from its original archived banks.
