# O’Leary roof cores: why both stock roofs stayed

The [two genuine Chase frames](oleary-native-pair.md) confirmed that both stock roofs are visible on the existing Railway Station departure. That test identified actual flat game shapes. It did not establish that either was historically flat, or that a replacement would be accurate.

Two fixed outlines, q20213 rows **124** and **180**, went through a source-separated test. We fitted only the designated training areas and withheld three physically separated strips. Only the first roof produced a candidate that qualified for an independent test. The second did not fit any of its predeclared roof shapes well enough: 41 of its 43 options missed the training error limit and two lacked the required pitch-class support. Its held elevations were not examined.

## The first roof improved, but missed the absolute limit

The first stock outline is a U with two wings and a short connecting section. The candidate retained that outline and its open court. The same fixed model was compared with 209 independent held spatial cells from the **same** historical acquisition:

| Held footprint section | Occupied cells | 90th-percentile absolute error | Frozen section limit |
| --- | ---: | ---: | ---: |
| Short connector strip | 75 | **0.913 m** | 0.480 m |
| First separate wing strip | 67 | 0.203 m | 0.480 m |
| Second separate wing strip | 67 | 0.195 m | 0.480 m |
| All three strips | 209 | **0.470 m** | 0.380 m |

The old game cap scored **1.748 m** on those same cells. The training-aligned stock and the training-only flat cap both scored **1.750 m**; they are the same constant comparator here, not two separate confirmations. The fit had a **0.122 m** median absolute error, but two individual pitch classes also exceeded their frozen P90 limits. The staged Float32 surface agreed with the analytic source candidate to within 0.000050 m at the assessed probes, so these failures aren't explained by world coordinates or rounding.

[Aggregate evidence and scope](oleary-historical-core-hold.json). The source was the [original PEI 2020 CanElevation object already listed here](publisher-headers.json), with survey XY in EPSG:2961 and CGVD2013 orthometric metre heights under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Exactly **2,591,015** bytes were read in 13 verified conditional response ranges for the original two-owner study. The independent score reused the sealed local bytes; it made no additional requests. The two original model holds are not missing downloads.

**No scenery was changed.** The stronger agreement on the two wing strips does not erase the agreed whole-roof gate, authorize cutting out the troublesome connector, or qualify roof edges, walls, colour, eaves or current appearance. No samples were retaken or used to redesign the fit. All previously protected nearby actors, including the separate station and industrial/warehouse studies, are untouched.

From the repository root, verify the archived decision without downloading or opening any sample returns:

~~~sh
python tools/qa/regional-roof-screen/verify-oleary-core-hold.py
~~~

This rechecks the frozen test against the published aggregates, rather than reconstructing restricted per-cell observations or rendering a candidate.
