# Wood Islands | the block-shaped bank is not just a material problem

The original three selected shore quads span **146.38 m** in the game.
The old mesh uses upright curtain faces roughly 4–6 m from top to foot.
We replayed nineteen fixed locations across each from the original
Float32 vertex stream, then sampled paired 2020 Natural Resources
Canada one-metre surface and bare-earth data across the same horizontal
positions. Seaward and landward measurements are in the same datum
and the same source crop, not two unrelated elevation maps.

| Original quad | Dated bare earth below original terrain baseline at the curtain, median | Dated bare earth median at the old line | At 20 m landward |
| --- | ---: | ---: | ---: |
| 200 | 4.77 m | −0.27 m | 8.08 m |
| 201 | 5.58 m | −0.58 m | 4.48 m |
| 202 | 4.54 m | −0.58 m | 3.17 m |

The first column removes the original **0.72 m** curtain-only drawing
lift before comparing to the historical bare-earth datum. It does not
subtract the simulator's separate regular-ground lift. The surface and
bare-earth medians differ by about 3–5 cm on the old line in these samples.
Across the measured 4–20 m landward band, the median rise is 0.23–0.50 m
per metre, rather than a vertical face at the old shore line. This shows
the failure of skinning the whole bank as one smooth vertical wall. It
does not establish that the dated surfaces are current.

The packaged signed atlas and the historical elevation give separate
answers. Four metres landward of the old line, all 19 positions on each
of quads 201 and 202 are on the dry side of the packaged atlas; 18 and 19
of those positions are respectively below the game's sea plane in the
dated bare-earth raster. At 20 m landward, all 57 sampled positions on
the three quads are at least 0.25 m above the game sea plane. This contrast
explains why a raw height swap near the water could remove old coverage.
It is not a diagnosis of the later final-frame water material.

A negative source elevation is **not** a waterline or proof of an
underwater cell. These numbers do not determine tidal state, surface
materials, engineered structures, collision, or where to classify a
new shoreline. The old signed wet/dry masks and native water/terrain
owners still need joint protection before any different shape enters
the game. The optional narrow sky-seam treatment is separate.

## Replay

Run this from the repository with GDAL (including its Python binding)
and NumPy. Only one 310 × 165 source window is requested for each asset.
The archived little-endian Float32 excerpt is precisely 18 positions
from the original game buffer. The package includes no provider image,
raster, or bathymetry.

```sh
p=tools/geodata/wood-islands-bank-profiles
w="$(mktemp -d)"
for k in dtm dsm; do
  u="https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-$k.tif"
  curl -fsS -r 0-16383 "$u" -o "$w/$k.head"
  GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif \
    gdal_translate -q -co COMPRESS=DEFLATE -projwin 2425820 287420 2426130 287255 \
      "/vsicurl/$u" "$w/$k.tif"
done
(cd "$p" && sha256sum -c SHA256SUMS)
python3 -B "$p/check_profiles.py" "$w" "$PWD" > "$w/actual.json"
cmp "$w/actual.json" "$p/profiles.json"
```

Includes derived information from [Natural Resources Canada HRDEM](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995)
under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
See the [original native seam and receiver evidence](../../../docs/qa/wood-islands-coast/)
for the flight context.
