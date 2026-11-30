# UPEI skyline: measured source intake

These two bounded one-metre elevation windows cover the most prominent
generic building masses in the [southwest stock views](../dalton-quad-stock-scout/).
They do not contain imagery or game meshes. These values are a basis for
testing a roof shape, not evidence that a stock row represents one building,
that every roof surface was visible to the survey, or that the roofs match
today. No flight, renderer, terrain, asset or download changed.

| Signed building-atlas row | Raster cells (rows × columns) | Cells >1.5 m inside old footprint | DSM 5th to 95th percentile |
| --- | ---: | ---: | ---: |
| q1200031/100 | 84 × 59 | 829 | 40.98–44.77 m |
| q1200031/93 | 184 × 207 | 9,347 | 28.47–43.66 m |

The two input rasters share a north-up 1 m grid, NAD83(CSRS) / Canada
Atlas Lambert and orthometric heights in CGVD2013. Values come from the same
[Natural Resources Canada high-resolution elevation mosaic](https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b?res_page=1)
and same uncontested control window as the [Dalton Hall build study](../../art/dalton-hall/).
The original 31-corner Dalton control's paired raster digest had to agree
before any new window was accepted. The 12/60-corner stock identities,
native grid bounds, input hashes and source statistics are in
[`windows/receipt.json`](windows/receipt.json). The exact compressed arrays
are DSM then DTM, little-endian float32, row-major, with no interpolation
or rounding. There are no province imagery files or campus source photos
in this folder.

These depth differences cannot establish architectural type alone. Preserve
footprints and toe elevations; separately fit and corroborate each wing.
Keep inherited measured plane and unverified current trim distinguishable.
A correction that mainly changes one ambiguous area should not be counted
as completion of the campus or the province.

## Reproduce

From here, verify cached bytes without network:

```sh
python verify-windows.py
```

To check against the official bounded source again, use a GDAL-enabled
Python with NumPy (tested with GDAL 3.10.3):

```sh
python read-roof-windows.py --repo /path/to/project --out /fresh/roof-samples
```

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
