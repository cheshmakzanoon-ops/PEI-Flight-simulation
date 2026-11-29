# A water-plane repair fails independently of the fill material

The [original sky-gap diagnosis](README.md) asks why a sliver of sky can appear inside the bank. Painting sea into it would be a different and incorrect fix. On the **unchanged ocean plane at game Y −0.055 m**, all 221 closed screen-pixel footprints from the two original Chase frames lie inside the *same original Statistics Canada land polygon that supplied the simulator’s coarser signed raster*.

| Original pose | Exact sky-colour pixels | Robust centers above the two registered segments | Closest edge of any such entire projected pixel to the vector shoreline |
| --- | ---: | ---: | ---: |
| 16.02 s | 80 | 38 | 24.74 m inland |
| 18.08 s | 141 | 93 | 19.15 m inland |

These are game-plane distances, not present tidal heights or a high-resolution survey. The cartographic vector and coarse atlas share a source: they are independent representations, **not** independent coast surveys. No ocean or land was altered. The predeclared geometry gate found no water-facing candidate at either view, so no hydro point cloud was requested or read.

The [frozen question](ocean-plane-preregistered-question.json) and [numerical report](ocean-plane-original-vector.json) retain all original footprint bounds and the 0 m² intersection of qualifying water-facing areas. The calculation uses the real 2021 PRUID11 polygon including islands/holes, finite 650 km ocean mesh, authentic camera and all four corners of each full pixel. No centreline, camera-height approximation, or inferred tide is substituted.

With the same dependencies and full original frames as the [base replay](README.md#recheck), the exact source GeoJSON whose hash is in `public/world/cover.json`, and Python GDAL/OGR:

```sh
python tools/qa/seacow-sky-gap/water-veto.py . path/to/stock-capture path/to/statcan.geojson
```

The command does not download surveys. `PEI_NUMPY_PYTHON` may identify a separate NumPy/Pillow interpreter for the original pixel-ray pass when GDAL is installed into a different Python.
