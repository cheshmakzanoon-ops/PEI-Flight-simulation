# Tignish: historical pitch screen for seven original roofs

This is survey evidence, not an in-game replacement. It establishes which already selected ordinary building interiors are consistent with a simple pitched shape in the 2020 point cloud. It cannot establish their roof perimeter, eaves, cladding, current condition, absolute placement or appearance from the flight camera. Existing default buildings and streets do not change.

| Original q22301 row | Held cells | Pitch model p90 absolute error | Decision |
| --- | ---: | ---: | --- |
| 48 | 214 | 0.148 m | Interior pitch supported |
| 90 | 244 | 1.235 m | Hold |
| 237 | 303 | 1.022 m | Hold |
| 262 | 236 | 0.234 m | Interior pitch supported; extent not established |
| 354 | 152 | 0.079 m | Interior pitch supported |
| 371 | 76 | 0.069 m | Interior pitch supported |
| 573 | 126 | 0.375 m | Hold |

The seven fixed row IDs come from the signed original packed building tile, not from looking for easy-to-fit buildings in the point cloud. This is not a whitelist for changing seven façades or four entire roofs. Raw returns are assigned to geographically interleaved train and held cells **before** computing grouped medians. Training points near a held cell are removed, including diagonal corners. No retained training and held points can share a grouping cell. Candidate pitch and direction are ranked by training residual among models that have sufficient support on both sides. The held-Z acceptance limits and single-plane comparison were fixed in [the prelock](HISTORICAL-PRELOCK.md). The result record retains slopes and errors, not absolute elevations, raw returns or reconstructed addresses. All 5,224 eligible returns carry the same point-source ID (30711). The holdout is a different spatial partition of one source, not a second survey.

## Replay

Natural Resources Canada: [PEI LiDAR point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) and [Automatically Extracted Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6), under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The two 2020 source files, [321000_767000](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_321000_767000.copc.laz) and [321000_768000](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_321000_768000.copc.laz), are not redistributed. Save under the short names in [LIDAR-SOURCE.sha256](LIDAR-SOURCE.sha256). The source tile identifiers use a different grid from the horizontal EPSG:2961 coordinates read from the actual point clouds.

With Python 3, NumPy, laspy with lazrs, and GDAL's `gdaltransform`, from the repo root:

```sh
work="$(mktemp -d)"
python3 -B tools/geodata/tignish-q22301-historical-pitch/replay.py \
  "$PWD" /path/to/pinned-copc-files "$work/relative-surface.json"
```

The reader checks both original source SHA-256 values, the complete packed atlas, and the exact original tile bytes before exposing height samples to the fit. See [the frozen recorded result](EXPECTED-RELATIVE-SURFACE.json) for full errors and cohort counts. Floating point builds may differ in the last digits; do not use a different input or change thresholds to reproduce a decision.
