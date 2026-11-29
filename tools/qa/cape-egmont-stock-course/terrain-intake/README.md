# Cape Egmont: measured dry plateau, held from flight

The optional original art and the stock coastal departure have separate
gates. This note explains an outstanding geometry mismatch. Nothing in
the survey intake below replaces the in-flight terrain, alters its
contact or authorizes a new footing.

Within 8 m of the earlier archive point, 244 original class-2 first
returns survived the fixed filters after sampling one return per
one-metre cell. The 1 m bare-earth raster agrees with these returns
to 0.022 m at the 90th percentile, without fitting an offset. **Only
one flight line, 17175, covers the eligible core.** The predeclared
two-line gate therefore remains on HOLD. The earlier archived 49-point
check used the same mosaic and is not independent validation.

The exact original N112 in-flight terrain shape, using the original
q4-13 typed coordinates, is about 3.33 m lower than the source plus
the existing 0.12 m rendering lift at these points; the absolute
90th-percentile difference is 3.62 m. This is a mismatch in the
displayed ground, not a constant datum correction, measurement of the
post-relocation footing, or finding about dedicated flight contact.
The point-cloud file declares horizontal EPSG:2961 but no vertical
CRS in its WKT; the NRCan product specifies CGVD2013 separately.

[Source and fixed screening design](PRELOCK.md) · [raster vs. raw line](dtm-replay.json) ·
[original typed terrain vs. raw line](egmont-old-replay.json)

## Reproduce without embedding terrain source

[NRCan 2020 CanElevation](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947).
Contains information licensed under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
The [COPC object](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_312000_706000.copc.laz) has
ETag `d369a39fc580f21b9c923e3b845ce28f-2`; the
[DTM mosaic](https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/10_3-mosaic-1m-dtm.tif)
has ETag `eb6a8f985dbf26b24d503d1502ce589b-2727`. Use only the original
projected 40×40 m crop, not a whole mosaic download or resample. No raw
coordinates or source raster is committed.

Run from the repo root using local Python with NumPy, laspy 2.7 and
lazrs 0.8, GDAL and Node 24 with the project dependencies:

```sh
R=$PWD
P=$R/tools/qa/cape-egmont-stock-course/terrain-intake
W=$(mktemp -d)
cd "$W"
# Save the source 12.17 MB COPC here as source.copc.laz.
T=https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/10_3-mosaic-1m-dtm.tif
GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR gdal_translate -q \
  -projwin 2306355 280464 2306395 280424 "/vsicurl/$T" DTM-window.tif
gdal_translate -q -of XYZ DTM-window.tif DTM-centres.xyz
python "$P/validate-egmont-raw.py"
node --experimental-strip-types "$P/egmont-ground-old.mjs" "$R"
```
