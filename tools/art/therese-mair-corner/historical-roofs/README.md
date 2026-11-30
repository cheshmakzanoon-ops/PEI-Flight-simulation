# Georgetown Mair corner | two historical roof fields

**Detached held-sample analysis only.** The existing q11220/90 stock
building stays intact. The [studio art](../studio/) still has no world
placement. This checks whether the two adjacent registered plan areas
contain two separately fitted pitched roof fields in the historical
point cloud. It is not a roof edge, wall or placement survey.

| Projected plan label | Accepted 2020 roof returns | Held medians / grid cells | Held 90th-percentile error, single plane / pitched |
| --- | ---: | ---: | ---: |
| 109783 (museum locator) | 773 | 119 / 36 | 2.064 m / 0.154 m |
| 109784 (separate neighbor) | 546 | 82 / 26 | 1.897 m / 0.224 m |

The two pitched fits beat the preregistered thresholds for held spatial
medians. Their modeled interior ridge centers differ by about 2.70 m
within the source's local heights. The source file declares EPSG:2961
horizontally but does not identify a vertical reference in its stored
WKT. The fit does not establish absolute elevations or ground contact.
The accepted interior classifications did not share samples between
these two plan areas. Both use the same historical point-source identifier,
so this is **one 2020 acquisition**, not independent flights or dates.
The split applies to grouped medians: a few training groups contain raw
points from held-grid cells, and the coded reserve covers cardinal edges,
not all diagonal corners. This is not a separated raw-point validation.

The more recent plan shapes select interior sampling domains and do not
disclose any historical eave edges. This result does not authorize
seating the studio model, changing its authored dimensions, removing
the neighbor, or recoloring the stocked shell.

[Prespecified screen](MAIR-HISTORICAL-ROOF-PRELOCK.md) ·
[Numeric result](MAIR-HISTORICAL-ROOF-FIRST.json) ·
[Independent sample and overlap audit](INDEPENDENT.json)

## Sources and replay

- [Natural Resources Canada, PEI 2020 CanElevation](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947).
  Save the official [436000/681000 tile](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_436000_681000.copc.laz)
  locally as source-436000-681000.copc.laz. Federal data retains its
  [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- [PEI Building Footprints 2026, public geometry query](https://gis.princeedwardisland.ca/server/rest/services/GeoLincData/Building_Footprints_2026/MapServer/0).
  Save the bounding-envelope query as FOOTPRINTS.json. The output below
  contains no third-party polygons, imagery or raw point returns.
- The original signed NRCan q11220 slice authenticates the stock proxy
  identifier, not the geometry of the modern plans.

Use Python, NumPy, laspy with COPC support, and GDAL's gdaltransform.
Place a copy of MAIR-HISTORICAL-ROOF-PRELOCK.md beside those two inputs.
The PEI query parameters were:

```text
geometry=-62.5335,46.1806,-62.5310,46.1823
geometryType=esriGeometryEnvelope
inSR=4326
outSR=4326
returnGeometry=true
f=pjson
outFields=OBJECTID_1,STRUCT_ID,SOURCE,SOURCETYPE,SOURCEDATE,FCODE1,DESCRIPTION1
```

From the player root, run with no earlier result in that scratch folder:

```sh
python3 tools/art/therese-mair-corner/historical-roofs/mair-refit.py /path/to/scratch "$PWD"
```

Sources are pinned by SHA-256. If a provider returns different bytes do not
silently change the fit inputs. The routine writes a numeric report only.

The [museum-only roof core](../museum-roof-core/) turns one frozen,
68 m² supported patch into two joined open slopes and a portable model.
It remains unplaced. A separate neighboring core failed continuous
point support; that does not negate the earlier fitted roof samples.
