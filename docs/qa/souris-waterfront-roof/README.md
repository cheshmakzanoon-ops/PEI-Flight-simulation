# Souris waterfront: existing roof and the historical survey

![Three original Chase views with the same flat stock roof marked for measurement, not replaced](native-roof-roles.webp)

This is one existing flat roof on **Souris · waterfront pass**. In one natural,
neutral Chase flight, the first fixed capture follows trusted **Begin flight**.
The same six original roof triangles were found in all three views. The pink
marks identify the old surface; they are not a roof material or new artwork.

| Fixed view | Visible original pixels | Fully signed four-sample pixels |
| --- | ---: | ---: |
| 18.089 s | 34 | 16 |
| 22.022 s | 87 | 62 |
| 26.078 s | 798 | 735 |

There was no marked pixel outside the closed projection of the exact retained
original triangles. Native alpha and the original draw queue stayed identical,
and removing the signal restored the complete original frame. The first
two views show very little of the building; they are useful for identity
and streaming, not a close-up judgement.

The [native receipt](native.json), [independent optical reproduction](independent-native.json)
and [source-bound replay](../../../tools/qa/souris-waterfront-roof/) show what the
original game displayed. The compact optical archive does not reconstruct
the background or the full images.

## Historical source

The exact footprint is from the 2020 Natural Resources Canada automatically
extracted footprint data already used by Standard. The separate
[CanElevation airborne LiDAR catalogue](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947)
and [Open Government Licence](https://open.canada.ca/en/open-government-licence-canada)
apply to the point source used for the historical roof check. The point tile's
literal source projection and elevation reference were confirmed from its
immutable metadata before modeling: **EPSG:2961 and CGVD2013 metres**.
The smaller grid in the file's name is not the point coordinates.

The bounded acquisition retained five compressed leaves from one tile,
not the entire source file. It used 1,676,325 bytes including the earlier
metadata verification. A stored compressed chunk can include other points;
analysis allowed only the fixed interior of the original roof, with separate
author and holdout cells. No whole tile or raw point samples are published.

## Decision: keep the original roof

A single detached gable was fitted on **30** author cells, then cut into
**16** correctly registered Float32 faces inside the original six roof
triangles. Measurements from **77 separate held cells** were not used to
fit or choose the candidate. The frozen shape failed that one comparison:

| Check | Observed | Required |
| --- | ---: | ---: |
| Absolute 90th-percentile height error | 0.619 m | at most 0.38 m |
| Held strips, individual 90th-percentile error | 0.531 / 0.692 / 0.797 m | each at most 0.48 m |
| Signed median error | −0.261 m | magnitude at most 0.14 m |
| Share of errors greater than 0.65 m | 9.09% | at most 8% |
| Improvement over same-sample flat comparisons | 0.309 m / 33.31% | at least 0.25 m and 35% |

The detached slope was better than the flat comparators in absolute error,
but not by the required percentage, and the individual strips were too far
off. Both constant comparators gave the same result. No more measurements
were read to tune the result, and no gameplay or wall/roof model changed.
Even a historical interior success would need independent wall and eave
checks before installation, and would not describe a current building.

[One-shot held aggregate](historical-held-aggregate.json) ·
[Bounded source and fit summary](historical-custody-summary.json) ·
[Independent detached mesh checks](independent-detached.json) ·
[Rules fixed before samples](../../../tools/qa/souris-waterfront-roof/historical/PROSPECTIVE.md)
