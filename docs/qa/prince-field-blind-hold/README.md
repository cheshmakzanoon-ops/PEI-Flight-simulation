# Prince field relief: held validation

**Decision: hold. No scenery or flight-contact changes.** This historical terrain candidate was tested against a single preregistered set of point-cloud measurements on Prince County tile `10-14` (study ID `prince-field-10-14-v3`). The 90th-percentile height error fell from **2.819 m to 0.427 m**, but the candidate missed the frozen **0.350 m** ceiling. All 11 sampled parents improved and the median signed error was +0.059 m. That did not waive the absolute gate.

The [aggregate receipt](aggregate.json) includes the original counts, acceptance checks, 11 anonymized parent scores, and custody fingerprints. It contains no individual elevation, point location, author sample, or blind window coordinates.

## Qualification and disposition

The study used the existing `prince-mapped-farmland-pass` departure and stock terrain. Two directly submitted stock Chase views, about 132 and 135 seconds into a controlled course with sampled transit frames, verified that all 11 target parents could be seen. There was no candidate visual test after the blinded result.

The first authored candidate failed the preset slope cap. A separately sealed transition repair met that cap, but failed the strict geometric comparison inside the actual closed two-metre stock collar. A final representation change adjusted only two inserted, zero-weight stock knots by less than 6.1 mm. Its source geometry, surrounding terrain, and original rim stayed fixed. That last representation passed the continuous collar check (1.921 µm against 2 µm) and the slope check (0.4490 against 0.450 m/m). It was the only version checked against the sealed independent point set. No version was fitted or re-ranked using those results.

## Reproduce the method

1. Authenticate the original stock Three.js r187 terrain tile and the fixed 11-parent roster. Preserve the stock indexed triangle heights, original rim, and the +0.12 m mesh lift.
2. Seal 11 spatially separated 12 m squares in the original EPSG:3979 raster grid before opening any fine source. Fit the historical [original NRCan PEI 2020 1 m DTM](https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-dtm.tif) with the 2,082 frozen original pixel centres. Exclude any source pixel whose full footprint touches the closed six-metre moat around a blind square.
3. Seal the candidate arrays, topology and verification before opening the original [NRCan PEI 2020 point-cloud source](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947). Authenticate the exact COPC file and byte ranges. Use only points in the fixed validation rectangles in the scoring fold, excluding synthetic, withheld, and overlap points and requiring original single class-2 ground returns. The products share a survey campaign; the evidence is spatially withheld, not a separate survey.
4. At each real point's horizontal position, evaluate both indexed triangle surfaces after removing the same 0.12 m rendering lift. Median each signed residual by its original 1 m test cell. Give each cell equal weight, and apply the previously frozen absolute error, relative error, median bias and coverage gates without tuning. This run retained **4,995** unique qualifying points across **1,487** distinct paired cells and all 11 parents.

This aggregate preserves the review method and result without redistributing source rows, the held-window roster, or a rendered replacement. Source data is available under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The result describes historical bare-earth model fidelity on this fold; it does not certify the condition of the current farm.
