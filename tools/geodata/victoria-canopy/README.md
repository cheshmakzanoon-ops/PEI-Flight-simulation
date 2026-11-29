# Victoria: a historical, multi-crown envelope

A broad, irregular cluster east of the [seaport light](../victoria-seaport/) is distinguishable from the compact, flat gallery of the museum in the **original 2020 CanElevation** survey. Class 1 means *unclassified*, not *tree*. Several forms of evidence support a foliage interpretation: the cluster spans about 18.3 × 20.2 m; it includes many multiple-return pulses and elevated returns spread across 7.2 m of height rather than a flat level; [the documented ground view in 2022](https://commons.wikimedia.org/wiki/File:2022_Leards_Front_Range_01.jpg) shows a broad tree beside the light; and two 20 m pixels of the independent 4 September 2025 Sentinel-2 scene are classified as vegetation. These are **two optical pixels**, not 953 independent confirmations. This does not identify a species, two particular trees, or the present-day garden. No photograph or classified raster is used as a texture.

## What was fitted, and what was held

Our first proposed **individual-tree** scope failed: 30 author returns extend beyond its 20 m radius. Dropping them would falsely make a complete tree. The separate [group protocol](group-protocol.json) instead froze the entire connected component including all its extensions (maximum radius 21.97 m), before testing the held fold. The site was already scouted for the adjacent building; the object was not a blind discovery.

The original native 62 m square is centred on the independently registered museum. Distinct 1 m XY cells assign vegetation first returns to either authoring or evaluation. The ground model uses nearby valid class-2 points from both folds, and some later pulse returns cross cell boundaries, so this is **a held spatial first-return test**, not independent flights or disjoint complete pulses. Withheld, synthetic and noise returns are excluded; class-6 and adjacent high objects are checked before deduplication.

| Historical return measure | Author | Held |
|---|---:|---:|
| Elevated first returns in the scoped component | 570 | 383 |
| Multiple returns among those first pulses | 261 | 163 |
| Distinct 1 m cells | 106 | 69 |
| Upper-tercile occupied cells | 39 | 23 |

The 23 upper held cells all have a fitted neighbour and the upper-height estimate has a **0.457 m P90** absolute error (0.830 m worst). The actual modeled close cutout is looser: nine vertical CPU rays through its bilinear base alpha, at each of those held locations, hit some bark or leaves in 23/23 cells. P90 visible-top error is **0.846 m**. At the most weakly represented west location, the model reaches only **6.975 m** against **10.728 m** measured (3.753 m low). That deficiency remains in the shipped asset. The test approximates a small top aperture; it does not certify branch shapes or the on-screen texture’s mip level. No held point was used to place an authored leaf.

## Reproduce

Use Python 3 with NumPy, SciPy, `laspy`, `lazrs`, and `pyproj`, Node ≥22.12, and the repository's pinned Three.js. For the optional original optical check, also install GDAL Python bindings. The large official source file stays outside the repository. From the game root after `npm ci`:

```sh
set -eu
repo="$PWD"; tool="$repo/tools/geodata/victoria-canopy"; w="$(mktemp -d)"
cp "$repo/tools/geodata/victoria-seaport/source/deck-cap-fit.json" "$w/landmark.json"
curl -fL 'https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_362000_684000.copc.laz' -o "$w/684000.copc.laz"
python "$tool/prep.py" "$w" "$w/684000.copc.laz"
python "$tool/cluster.py" "$w"
python "$tool/groupfit.py" "$w"
python "$tool/nodes.py" "$w"
cmp "$w/generated/samples.generated.ts" "$repo/src/render/victoria-canopy/samples.generated.ts"
python "$tool/raypoints.py" "$w" fit
node --experimental-strip-types "$tool/optical.mjs" "$w/fit-rays.json"
python "$tool/grouptest.py" "$w"
python "$tool/raypoints.py" "$w" held
node --experimental-strip-types "$tool/optical.mjs" "$w/held-rays.json"
for p in fit held; do node --experimental-strip-types "$tool/stock-side.mjs" "$repo" "$w/$p-geos.json"; done
```

The COPC file's SHA-256 is `6842dcb903220f83791a1221fb89bbf91505ef9ad9d589f3afff3785c17dd772`. The frozen author envelope is `76d118770fc4649ca91b1a17f90076a28429d0dbcf9bea462aceccd71f789e9a`; review refuses a changed one. The reproducible `samples.generated.ts` comes only from author cells. The exact current ordinary roads and hedges are checked separately: the nearest mapped road centre is ≥25.09 m from any of the 953 elevated firsts; source hedge clearance exceeds 424 m and all 953 bind to positive signed land. The actual leaf triangles are also checked against the detailed grade, signed shoreline and original museum footprint before visual release; the runtime uses the real, already-mounted vegetation roster.

For optional cross-date cover evidence, fetch the exact `classificationUrl` of `S2B_20TMS_20250904_1_L2A` from [the committed source list](../../../public/world/color.sources.json); use `python "$tool/optical-cover.py" "$w" /path/to/SCL.tif "$repo"`. This checks the source asset SHA and both geographic partitions and reports the two 20 m pixel indices.

[NRCan CanElevation](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) and [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada); optical corroboration contains modified Copernicus Sentinel data (2025). The shore, two original basal supports, leaf shading and individual limbs are not fresh survey observations.
