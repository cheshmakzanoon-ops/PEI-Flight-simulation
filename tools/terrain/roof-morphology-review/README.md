# Comparing roof shapes against held LiDAR points

An offline review tool for proposing roof forms without forcing a pitched
roof onto every mapped building. It compares flat, single-plane, ridge,
and hip models on already qualified interior LiDAR returns. Selection uses
training blocks only. The second command validates the selected form on
spatially separate held blocks without refitting.

This is not a point-cloud downloader, a geometry generator, a proof of
actual exterior eaves, or part of the simulator runtime. A good held fit
measures interior shape support in one acquisition, not a second survey,
the present roof, historic paint, or the façades. Check footprint
alignment, point-class evidence, adjacent trees, and the vertical datum
separately before rendering any roof. See the [predeclared rules](PRELOCK.md).

## Input

Use Python 3 with NumPy and SciPy. Each source row is
`[easting_m, northing_m, elevation_m, spatial_block_id]` in the verified
metric source CRS. Owner IDs must match between the two files. Author and
held IDs for a given owner must not share a spatial block. Split spatial
blocks before reading held densities or elevations; retain source hashes
and don't discard inconvenient held rows.

The author JSON uses scope `qualified-roof-interior-training-only`, an
`owners` array, and per-owner objects with `id` and `train`. The held
JSON uses scope `qualified-roof-interior-held-only`, `owners`, and
per-owner keys `id` and `held`. A pipeline must qualify source points
as roof interiors before preparing either file; the fitting tool knows
nothing about vegetation or capture conditions.

```sh
cd tools/terrain/roof-morphology-review
python3 -B check_synthetic.py
python3 -B check_roof_morphology.py author train.json > frozen-author.json
sha256sum frozen-author.json
# Only after freezing family and coefficients:
python3 -B check_roof_morphology.py check frozen-author.json held.json > evidence.json
```

Synthetic tests exercise flat, shed, ridge and hip controls. They do not
provide evidence for a PEI property. A HOLD is a valid result and should
not be changed by trying another model on the same held points.

For data provenance see [World sources](../../../docs/WORLD.md), and for
public Canadian elevation source terms see the [NRCan LiDAR series](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947).
