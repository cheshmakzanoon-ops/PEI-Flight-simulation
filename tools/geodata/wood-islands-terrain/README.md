# Wood Islands: native and stock terrain comparison

The terrain around the relocated Wood Islands Lighthouse is below the native
survey surface in the simulator. This workbench separates the source grid and
processing steps; it does not raise the entire province, replace a building,
change collision, or publish a new terrain patch.

At the Coast Guard's approximate public position, the native 2020 1 m DTM and
the pinned historical mosaic have byte-identical registered 48 × 48 Float32
windows. Both use CGVD2013 orthometric metres. The native-interpolated
elevation is 8.198 m; the mosaic's 32 m overview gives 7.443 m; local replay
of the overview's 47 m bilinear output gives 5.845 m before the final integer
rounding and gameplay lift. The exact stock contact sample is 5.989 m. The
diagnostic local warp matches 29 of 33 valid old integer cells with a maximum
error of 1 m. It is not an exact rebuild of the old atlas.

## Why this doesn't ship a grade repair

The stock dry mask certifies neither surveyed hardscape nor a foundation.
Inside this sampled hull the raw native surface is at least 0.272 m above the
original visual surface. Even with a 1 cm allowance, no closing point in the
hull is within 0.20 m. The existing road #19060 enters that hull, so enclosing
the measured mismatch in a larger closed patch would also enclose a protected
road segment. Cutting a hole or easing the terrain by eye would not provide
a measured seam. The harbor terrain, shoreline, and meshes stay unchanged. A
future replacement needs a combined layout and ground/road grade, not a
single station height or a global vertical adjustment.

## Reproduce

The [recorded receipt](wood-islands-terrain-replay.json) includes the numerical
controls and the hashes. Python 3, NumPy, Requests, GDAL (tested on 3.10.3), and
pyproj are needed for replay. From the repository root, write output to a fresh
file. The script alone makes no request without opt-in. With opt-in it reads
only 14 known conditional public byte ranges, under 4 MB in all, and refuses a
different object revision or range. A network refusal does not cause a full
download.

```sh
p=tools/geodata/wood-islands-terrain
python3 -B "$p/wood-islands-terrain-replay.py" . --fetch-exact-ranges > /tmp/wood-islands-replay-new.json
cmp /tmp/wood-islands-replay-new.json "$p/wood-islands-terrain-replay.json"
```

Natural Resources Canada [CanElevation HRDEM](https://open.canada.ca/data/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b),
dated PEI 2020 acquisition DTM and historical HRDEM Mosaic. Contains information
licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
No native dataset tile or aerial image is bundled. Not for real navigation.
