# Rebuild the east visual grade

The original four [NRCan CanElevation road-surface sources](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) are public 2020 survey objects under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The [series specification, §6.2](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/CanElevation-LiDARPointClouds_products_specs_EN.pdf) defines orthometric CGVD2013 metres. Object headers separately declare EPSG:2961, in metres. The tile grid in their filenames uses EPSG:2954. No commercial imagery, raw photographs or real-time data are used.

From a checked-out copy, use Node 24+ and Python 3.11+ with laspy/lazrs, SciPy, NumPy and pyproj:

~~~sh
D=/tmp/pei-bridge-grade-source
python tools/geodata/confederation-east-grade/prepare.py "$D" --fetch
python tools/geodata/confederation-east-grade/fit-and-score.py "$D" fit
python tools/geodata/confederation-east-grade/fit-and-score.py "$D" score
~~~

Downloading is optional: use --source-dir DIR with files named KEY.copc.laz from [the individual SHA-256/ETag/length manifest](sources.json). About 112 MB of original data; none is downloaded by the game. The renderer receives four coefficients and two original protected panel stations, never a point-cloud asset. No structural engineering, marine, navigation or vehicle simulation product is derived here.

The [initial protocol](measurement-protocol.md) and [shore tie amendment](shore-tie-protocol.md) record the explored area and withheld groups. The fit command opens only training cells. The score stage compares the existing and released JS elevations separately. The final guard moves each mathematical limit inward to the corresponding **already-existing panel vertex**: the renderer splits no faces and cannot change a triangle outside the declared study. See the [release and source limitations](../../../docs/qa/confederation-east-grade.md) and [numerical findings](findings.json).
