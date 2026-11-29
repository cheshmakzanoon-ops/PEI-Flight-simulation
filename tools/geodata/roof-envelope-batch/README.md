# Screening a region for measured roof envelopes

This offline tool takes one complete public 2020 point-cloud object, the signed source building atlas, and a **predeclared collection**. It finds which existing flat caps can be replaced by a defensible two-plane fit. It never overwrites the atlas or adds anything to the game. Only the separate [Charlottetown roof](../../../docs/qa/charlottetown-north-roof.md) was admitted in these two runs.

| Source collection | Fully eligible prior flat roofs | Fitted on training data | Passed blind interior | Passed independent perimeter | Passed native 1 m terrain and surface check |
| --- | ---: | ---: | ---: | ---: | ---: |
| Charlottetown · q120010 | 45 | 2 | 2 | 2 | **1** |
| Souris waterfront · q130331 | 68 | 4 | 1 | 0 | **0** |

Do not treat these fractions as a roof classification map or as an estimate of province-wide accuracy. The old roster exclusions and all rejection reasons remain in each case. The signed buildings and dated source geometry take precedence over a rendering preference.

## Reproduce the screen

Use the repository’s locked Node dependencies and Python with NumPy, SciPy, pyproj, GDAL/OGR, laspy and lazrs. The tool has **no downloader**. Obtain the complete [Charlottetown 2020 point cloud](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_390000_688000.copc.laz) or [Souris 2020 point cloud](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_457000_700000.copc.laz) from the official host and keep it local. The approved [case files](cases/) specify exact URL, bytes, all-file hash, acquisition identity, bounds, point count, signed tile and protected rows. From the project root:

```sh
tool=tools/geodata/roof-envelope-batch
case=charlottetown
w=$(mktemp -d)
python "$tool/batch.py" prepare --case "$tool/cases/$case.json" \
  --source /absolute/path/to/the/complete.copc.laz --repo . --work "$w"
python "$tool/batch.py" fit --work "$w"
seal=$(sha256sum "$w/author-seal.json" | cut -d' ' -f1)
python "$tool/batch.py" review --work "$w" --seal "$seal"
```

Use a **new** work directory for a different collection. A separate environment can be supplied for each dependency family with `--geo-python` on prepare and `--point-python` on prepare/fit/review. Every stage checks the committed numerical protocol. The shared [Tignish source method](../tignish-roof/README.md) still works unchanged with no regional case file.

1. **Prepare.** Validate the full source and atlas. Without using heights, census eligible old plans and physically partition whole metre cells into separate training and held files. A 1.25 m gap excludes cells that touch an interior holdout.
2. **Fit.** Work only from training cells, compare candidate two-plane roofs with horizontal and tilted fits, then freeze the complete fitted cohort before looking at either withheld slab.
3. **Review.** Run the frozen model on the two held slabs and on separate near-edge returns. A failure is a final decision for that case. A passing fit at this stage is not a game asset. The method does not tune a five-degree pitch, recolour a material, or move the owner in response to held results.

In the reported run, the complete regional author seals were `55f4e3bd2877ae73579c706f2f22a00a8ab354d5f5f2ab5b72198969c03686da` (Charlottetown) and `8d8f3c96555c0be66f7634608d8afebef11cf339507e22cb8e623b5b5d6b3dd3` (Souris). Floating-point libraries may round alternative recomputations slightly differently; never use a holdout to select among them.

## Compare with the actual previous mesh

The two surviving Charlottetown outlines each have two small, complete raster crops. They are 1 m unwarped samples in EPSG:3979, from the original DTM and DSM; the upstream URLs and multipart ETags and each local crop’s full SHA-256 are [registered here](fixtures/registration.json). The GIS source is the same historical survey as the point cloud, not current or independent acquisition. The old generated town roof itself, **not** the fitted flat comparator, is required at this stage.

```sh
./node_modules/.bin/esbuild "$tool/stock.mjs" --bundle --platform=node \
  --define:import.meta.env.BASE_URL='"/"' --format=esm --outfile="$w/stock.mjs"
for row in 19 343; do
  node "$w/stock.mjs" "$tool/cases/charlottetown.json" "$row" "$w/stock-$row.json"
  python "$tool/grade.py" --work "$w" --row "$row" --stock "$w/stock-$row.json" \
    --seal "$seal" --out "$w/grade-$row.json"
done
python "$tool/bake.py" --work "$w" --row 343 --stock "$w/stock-343.json" \
  --seal "$seal" --out "$w/planes-343.json"
python -m unittest discover -s "$tool" -p 'test_*.py' -v
```

The first row, **19**, has good median and 90th-percentile errors, but **six adjacent pixels** have absolute error above 1.4 m. It stays stock; the bake tool refuses it. The second, **343**, has 330 inset cells, a 0.52 m absolute 90th percentile versus 1.45 m on the previous cap, and a largest severe-error group of one. Its two converted planes reproduce the native predicted corner heights to within 0.000010 m. This checks coordinate conversion, **not** ten-micrometre source accuracy. The Source/Three.js renderer still needs separate wall/contact tests and a normal-flight visual comparison before any future asset can ship.

### Extending the tool

Add an official collection manifest explicitly, register its semantic hash, and identify protected owners and immutable measurement footprints **before** selecting a survivor. Do not widen these thresholds in a case file. Keep the ground and DSM verification independent of authoring. New towns with no signed grade window or stable rendered baseline fail closed rather than borrowing a nearby roof. Automatic new roof placement is deliberately absent.

Contains Natural Resources Canada [lidar point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947), [High Resolution Digital Elevation Model](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995) and [Automatically Extracted Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6), licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
