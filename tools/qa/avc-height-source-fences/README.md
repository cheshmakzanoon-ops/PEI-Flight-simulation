# Atlantic Veterinary College: survey evidence before a new roof

The major AVC building mass on the right of the [unaltered southwest
flight](../dalton-quad-stock-scout/) is one signed old atlas row,
q1200031/93. The game draws the large envelope as a flat roof at 45.137 m.
The real source varies substantially. No pictured new roof or current
wing-identification is asserted, and neither tested roof is installed.

| Exact source-only old-plan test | The observed height difference | Why no geometry |
| --- | --- | --- |
| [Southwest small lobe](sw/FIT.json) | Main observed level near 32.86 m | Too few training cells; the single-plane P90 was 2.71 m and misses a raised inset. |
| [Separately fixed 38→44 lobe](ne/FIT.json) | Older survey has about 29.63 m lower and 34.36 m higher levels | The two interior levels do not meet at the trial's sharp rectangular jump. Intermediate elevations consistently occur around all four sides. |

The [training-only shoulder audit](ne/SHOULDER-TRAIN-ONLY.json) explains
why the apparent transition is not an empty validation fold. These are
separate existing-plan evaluations, not patched versions of each other.
None establishes a named current wing or the extent of renovations.

## Direct point acquisition, no height fitting in this checkpoint

Open official [Natural Resources Canada airborne LiDAR](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947)
covers the same area and vintage as the derived raster. This permits
a denser geometry test, not a new acquisition date. A fixed partition
before reading any point heights left 7,914 inside old lobe limits for
authoring and 4,348 wholly withheld across distinct 4 m cells. Both use
the same recorded source ID, so this is spatial validation, *not*
an independent flightline. SDU has 2,869 / 1,471 available separately.

A local check of 645 ground-class points against the corresponding
immutable DTM found absolute P90 0.019 m, with no additive height shift
indicated. This supports the stated source datum (CGVD2013) locally,
not a permission to displace original wall toes or fly on a new runway.
The raw point tile and its contents are not bundled or added to the app.
The compact scripts and [partition receipt](lidar/partition-receipt.json)
document the staged process. Contains information licensed under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

To replay the rooftop raster limits, expand the exact archived
[`93-dsm-dtm.f32le.gz`](../upei-skyline-height-source/windows/93-dsm-dtm.f32le.gz)
beside its signed receipt into a fresh directory and emit the [original
stock triangles](../upei-main-roof-hold/emit-stock.mjs) to a fresh JSON.
The two `fit.py` files take `--survey` (SW) or `--intake` (38→44),
`--stock`, and `--out` and require Python GDAL, NumPy, SciPy. Compare
literal output bytes to each `FIT.json`. No renderer is required.
