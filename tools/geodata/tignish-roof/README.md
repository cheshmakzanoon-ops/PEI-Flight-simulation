# Audit the 2020 Tignish roof envelope

This is an offline source audit, not game code. The sole accepted roof, including its upper walls, is constructed in the existing ordinary Three.js tile. The [player-facing note](../../../docs/qa/tignish-neighbour-roof.md) shows before and after.

**Sources.** Natural Resources Canada, [2020 PEI LiDAR point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947), [HRDEM terrain and surface models](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995), and [Automatically Extracted Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6), under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Elevations are CGVD2013 metres. The two 38 × 46 m TIFFs are small, unwarped crops from the original 1 m mosaic, not photography. The data products can share an acquisition. An independent spatial check does not make the survey current or prove every part of the roof.

The signed archive contains 310 owner rows. Eligibility depends on source plan and size, a complete raw-data window, an originally flat fallback, and exclusion of the prior church, homes and roof studies. The preregistered census contains 34 candidates. A one-metre cell's entire support, not a random point from it, determines its membership. The two held slabs never train the models; a 1.25 m reserve separates training cells from them. Rejects are not rerun with new coefficients. Heights at the outer ring and the original ground mask are separate later checks. Read the JSON locks for precise limits.

## Reproduce

Requirements: Node with this project's locked dependencies and world assets, Python with NumPy, SciPy, GDAL/OGR, pyproj, laspy and lazrs. Prepare an empty private work directory and a trusted local copy of the public [2020 COPC, 69,119,327 bytes](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_321000_767000.copc.laz). It is not distributed here. From the repository root:

```sh
src="$PWD/tools/geodata/tignish-roof"
w="$(mktemp -d)"
mkdir "$w/input" "$w/full"
ln -s "/absolute/path/to/pei_2020_321000_767000.copc.laz" "$w/input/tignish-native-lidar.copc.laz"
cp "$src/"*.py "$src/"*-LOCK.json "$src/LOCK.json" "$w/"
cp "$src/fixtures/"*.tif "$w/full/"
python "$w/prepare.py" "$w" "$w/input" "$PWD"
python "$w/extract.py" "$w" "$w/input"
OPENBLAS_NUM_THREADS=1 python "$w/fit.py" "$w"
seal="$(sha256sum "$w/author-seal.json" | cut -d' ' -f1)"
python "$w/blind.py" "$w" "$seal"
```

The expected locked author seal is `52bee9b376f94d04611f9cc164c4969b39c24be53a649ec5c0e850a5a6b7b2da`. Libraries can round otherwise equivalent fitted values differently. The immutable registered roster and entire author-only release seal are also in `fixtures/` for exact-score replay without refitting. Start in an empty working directory, copy those two JSONs into it **instead of running prepare / fit**, run `extract.py`, then run `blind.py` with the expected release seal. Do not overwrite a failed score or retrain on the held cells.

```sh
python "$w/rim-points.py" "$w" "$w/input"
./node_modules/.bin/esbuild tools/qa/verify-tignish-neighbour-roof.mjs --bundle --platform=node \
  --define:import.meta.env.BASE_URL='"/"' --format=esm --outfile="$w/mesh.mjs"
node "$w/mesh.mjs" --write-registered-stock "$w/stock-real.json"
python "$src/verify-crops.py" "$PWD"
python "$w/check-full-grade.py" "$w" "$w/full"
python "$w/bake-world.py" "$w"
```

The mesh checker verifies the previous whole tile, all six untouched vertex attributes before and after the owner interval, new roof heights and projected area, material reuse, and every new wall-foot endpoint against the original piecewise-linear rim. `game-bake.json` records the conversion from native EPSG:2961 to the game's equirectangular coordinates; `CROP-LOCK.json` records the exact EPSG:3979 raster window and source ETags. No simulator download or new draw call is required to show this roof.
