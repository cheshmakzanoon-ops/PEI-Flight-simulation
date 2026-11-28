# New Glasgow Christian Church | measured 2020 roof evidence

**Dated study, not a replacement for the in-game church.** A one-metre
surface raster alone misses the narrow tall structure. The native 2020
airborne survey retains it. Neither source resolves the full current
plan or turns the 2012 art into a measured model.

| Test | Result |
| --- | --- |
| Highest 1 m surface cell inside the original stock footprint | 14.03 m above local bare earth |
| Highest unflagged building-class return inside the same footprint | 17.88 m above interpolated local bare earth |
| All building-class returns at or above 16 m on that stock footprint | 4 first returns, in a 0.24 × 0.50 m horizontal spread |
| Original footprint inset by 1 m | 589 building returns, all below 11 m |
| Inset portion of larger comparator outside the stock footprint | 41 surface raster cells; only 3 building-class point returns |

The tall raw returns lie near the mapped edge instead of above the
whole roof. They support a narrow high element, **not** a taller nave or
an overall building scale. The value is close to the stock catalog's
17.93 m height, but that is not independent evidence: both may trace
back to the same airborne acquisition. Do not treat the lower
one-metre raster maximum as a ceiling for a spire, or the highest
point return as the surveyed metal finial. The existing art estimates
the photographed historical core; those dimensions must not be
applied unchanged to the 2020 footprint.

The public point-cloud file declares only horizontal EPSG:2961. A local
test compared 5,107 exterior ground-class points to the registered
bare-earth raster. The residual median was −0.001 m, and the absolute
90th percentile was 0.050 m. This meets the predeclared **local**
comparison gate, not a claim to have independently established the
tile's vertical datum. Class and return labels don't establish facade
materials, current changes, or ground contact. The dated extent,
connected lower roof, exact point identity and flight comparison
remain separate gates.

## Replay

Use GDAL and NumPy/SciPy for the raster computations, and Python laspy
with the lazrs decoder for the COPC point reader. These can be different
Python environments. Run from the repository root. The raw responses
stay in a separate scratch directory. The COPC reader refuses redirects,
changed ETags, nonmatching byte ranges, or exceeding its 12 MB cap
(actual transport: 3,696,819 B).

```sh
p="$PWD/tools/geodata/new-glasgow-church-source"
w="$(mktemp -d)"
cp "$p/prelock.json" "$p/copc-prelock.json" "$w/"
dem=https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar
lidar=https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020
for k in dtm dsm; do
  u="$dem/PEI-Prince_Edward_Island_2020-1m-$k.tif"
  curl -fsS -r 0-16383 "$u" -o "$w/$k.head"
  GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif \
    gdal_translate -q -co COMPRESS=DEFLATE -projwin 2359908 310143 2360004 310047 \
      "/vsicurl/$u" "$w/2020-$k.tif"
done
curl -fsS -r 0-4095 "$lidar/pei_2020_373000_706000.copc.laz" -o "$w/copc.head"
curl -fsS --get \
  'https://gis.princeedwardisland.ca/server/rest/services/GeoLincData/Building_Footprints_2026/MapServer/0/query' \
  --data-urlencode 'where=OBJECTID_1=60860' \
  --data-urlencode 'outFields=OBJECTID_1,OBJECTID,SOURCE,SOURCETYPE,SOURCEDATE' \
  --data 'returnGeometry=true&outSR=4326&f=geojson' > "$w/footprints-617.geojson"
python3 -B "$p/score_rasters.py" "$PWD" "$w" > "$w/raster-actual.json"
python3 -B "$p/score_cloud.py" "$PWD" "$w" prepare
python3 -B "$p/read_cloud.py" "$w"
python3 -B "$p/score_cloud.py" "$PWD" "$w" > "$w/cloud-actual.json"
cmp "$w/raster-actual.json" "$p/SCORE.json"
cmp "$w/cloud-actual.json" "$p/COPC-CLUSTER-SCORE.json"
```

Sources: [NRCan High Resolution Digital Elevation Model](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995)
and the [2020 NRCan point-cloud tile listed above](copc-prelock.json),
under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
The public GeoLinc feature is queried only to compare two outlines.
No comparator coordinates, photos, rasters or individual raw points
ship in this package. No files in the game runtime were changed.
