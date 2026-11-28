# Holman Centre | coupled ground replay, not a map patch

**Hold.** The exact 2020 Natural Resources Canada one-metre bare-earth
window and the project's unmodified regular N112 terrain are comparable in
the same horizontal and vertical reference. The affected stock tile is
**8-13**. Its position and element arrays match the archived old arrays
byte-for-byte. Regular facet height at every one of the 66 original tests
also matches the old game measurement exactly.

The fixed original building remains unchanged. The prospective shared
support is the local part of road ordinal 2841 and the southern mapped
parking relation 20414875. These are proposals based on source outlines,
**not** verified native draw owners. The frozen diagnostic support keeps
stock buildings, other road and parking outlines and sidewalks clear. In
the first pass, a local correction interpolates allowed samples without
training on the 66 original controls or the 508 new blind block cells.

| Test | Stock absolute P90 | Candidate absolute P90 |
|---|---:|---:|
| Original west controls | 0.601 m | 0.571 m |
| Original south controls | 0.611 m | 0.328 m |
| New blind cells, west and south pooled | 0.623 m | 0.431 m |
| New blind south cells alone | 0.626 m | 0.456 m |

Do not use the pooled number to approve the east, west or south grades.
The west still fails the 0.45 m gate, and one pair of adjacent source
cells differs by 0.637 m in the proposed **correction**, not in measured
pavement elevation. This is not a grade people should see or drive over.

A separate, more permissive thought experiment freezes the exact support
and lets each allowed cell independently choose its best correction up to
the distance to a fixed cell. With a 0.06 m-per-metre axis-difference cap
on the correction, the best possible west P90 is **0.506 m**. It is still
**0.469 m** even with a 0.10 m cap. This rules out the current masked
approach at those caps, not all possible grade designs. Before more fitting,
check actual western road and parking submissions and whether they permit
a different support region; do not steepen the patch to force it through.
A continuous fit, surveyed curbs, actual native ownership and independent
normal-flight captures remain separate requirements. No runtime changes.

## Reproduce

Run from this checkout using Node with Three.js; Python 3 with GDAL, NumPy
and SciPy; and the GDAL command-line tools. This fetches one 228 × 196
window through HTTP byte-range reads, not the whole source raster.

```sh
p="$PWD/tools/geodata/holman-coupled-replay"
w="$(mktemp -d)"
u=https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-dtm.tif
curl -fsS -r 0-16383 -o "$w/dtm-16k.bin" "$u"
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif \
  gdal_translate -q -co COMPRESS=DEFLATE -projwin 2330384 292000 2330612 291804 \
    "/vsicurl/$u" "$w/holman-window.tif"
python3 -B "$p/source.py" "$PWD" "$w"
node --experimental-transform-types "$p/replay-stock.mjs" "$PWD" "$w" > "$w/stock.json"
python3 -B "$p/fit.py" "$PWD" "$w" > "$w/fit.json"
python3 -B "$p/bound.py" "$PWD" "$w" > "$w/bound.json"
cmp "$w/stock.json" "$p/BASE-REPLAY.json"
cmp "$w/fit.json" "$p/FIT-RESULT.json"
cmp "$w/bound.json" "$p/AXIS-SAFE-RESULT.json"
```

Original agency data: [Natural Resources Canada HRDEM](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995)
and [National Road Network](https://open.canada.ca/data/en/dataset/3d282116-e556-400c-9306-ca1a3cada77f),
under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
For the existing parking and sidewalk source, see the repository's
[OpenStreetMap parking data terms](../../../data/odbl/parking-surfaces/README.md).
The source raster, vectors, allowed-mask bytes and displacement array are
not redistributed here; the replay regenerates its temporary numeric inputs.
