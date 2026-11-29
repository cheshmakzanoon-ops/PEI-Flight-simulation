# Victoria Seaport Museum | geographical registration

**Landmark, not navigation.** The [Canadian Register of Historic Places](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=19185) identifies Leards Range Front Lighthouse (also Palmers Rear Range Light) at 2 Russell Street. It describes a tapered square shingled tower, flared cornice, railed platform, sash and projecting pediment. The [Prince Edward Island Lighthouse Society](https://peilighthousesociety.ca/index.php/lighthouses/range-lights/76-leard-s-front-range-light) lists a 10.7 m structure and a nominal coordinate (46°12′50.8″N, 63°29′19.7″W). These are not surveyed ground, light characteristics for operators, or an exact museum condition inventory.

**Establish the site independently of the game.** The complete signed NRCan AEB building tile `q01322` contains 470 features, but none within 48 m (nearest edge) of the registered art origin. An empty catalog is not location authority. We re-read the [original NRCan PEI 2020 point cloud](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947), [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). In a 38 m neighbourhood around the published coordinate there are **two distinct high features**. The broader group to the east does not reproduce the compact two-tier square geometry. The latter has a flat, centered gallery and a higher, much smaller cap at the registered museum, about 4.93 m north of the nominal GPS. They are unclassified returns, not class-6 building labels. Consistent single-return planes plus independent views and published structure dimensions resolve the ambiguity; neither proximity nor the highest point alone does.

| Quantity | Author half | Independently held pulse half |
|---|---|---|
| Gallery | 40 points (17 single); median Z 11.314 m | 37 within predefined platform aperture (18 single); median Z 11.311 m |
| Upper cap | 14 points (3 single); median Z 13.642 m | 27 within predefined cap aperture (9 single); median Z 13.661 m |
| Square axes | approx. 4.24 × 4.41 m, 26.15° counterclockwise from grid east | all 44 near-level check returns within fitted square + 0.30 m |

The coordinate in EPSG:2961 is **462297.088, 5117957.117**; the runtime position is WGS84 46.21415538, −63.48880187. Native Zs are in the same source frame: the LAS horizontal CRS explicitly says NAD83(CSRS) / UTM zone 20N but does not encode a vertical datum. The separate circumferential ground sample has median 3.051 m (20th/80th 2.960/3.128). This local difference gives the physical gallery height, not permission to edit terrain. The artistic plinth, wall thickness, selected openings, paint, lamp housing and terminal vent are not pointwise fitted, and the square's compass orientation is ambiguous by 90° from lidar alone. Independent ground-level dated views support the entrance generally facing WSW. Source heights describe 2020, not a present land survey.

**Repeat the split first.** The official original is about 22.8 MB and is not shipped. Use Python with `numpy`, `scipy`, `laspy`, and `lazrs`. In a writable empty directory:

```sh
curl -fL 'https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_362000_684000.copc.laz' -o 684000.copc.laz
# Set REPO to the repository checkout; working files go in this directory.
python "$REPO/tools/geodata/victoria-seaport/source/locate.py" "$PWD"
python "$REPO/tools/geodata/victoria-seaport/source/geometry.py" "$PWD" fit
python "$REPO/tools/geodata/victoria-seaport/source/geometry.py" "$PWD" review
```

The first step verifies the full object SHA-256 `6842dcb903220f83791a1221fb89bbf91505ef9ad9d589f3afff3785c17dd772` (S3 ETag `76e9d20a7cf3efcfbefdabe9ae1e4d36-3`), rejects noise/withheld/synthetic pulses, and assigns source first returns to two fixed groups by GPS pulse time. Ground is common height context, not used to split or fit the absolute cap/deck levels. Author-only selection uses a bounded square and repeatable horizontal levels. Held checks compare those bands to frozen dimensions and elevations. The JSON baseline preserves full-precision values; expect floating-point differences across BLAS versions. Do not use the two helpers as an automatic global landmark classifier.
