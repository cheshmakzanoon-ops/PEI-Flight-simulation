# The eastern Confederation Bridge approach

In the **Confederation Bridge** departure, follow the highway southwest from Borden-Carleton. The older model stayed high and flat almost to the PEI shore. The real road starts descending earlier: the simulator now follows that lower, more gradual profile for a 1.4 km measured core. The road and its markings, parapets, underside and existing support meshes move together. The central crossing, New Brunswick end, coastal contact and flight physics do not change.

![Before and after from one fixed oblique camera, then two matched ordinary Chase crops](confederation-east-grade.webp)

## What determined the shape

The 2020 [NRCan CanElevation point-cloud survey](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) supplies roadway surface heights, not a digital bridge model. Four source files cover the east reach. A narrow 3.6 m strip on the published road centreline yielded **285,891 distinct first returns**. The source [product specification, §6.2](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/CanElevation-LiDARPointClouds_products_specs_EN.pdf) defines orthometric CGVD2013 metres. The original road plan and simulator terrain were not translated to force a match.

A single short formula describes the ordinary shape: a level section, a smooth vertical curve and a shallow descending tangent. Only training cells determined its four numbers. Test areas were 50 m spatial blocks separated from training by exclusion strips, not a second survey flight. In **252 withheld two-metre cells across 12 blocks**, the 90th-percentile absolute error of the **actual Three.js road surface** fell from **14.51 m to 0.102 m**. The earlier ornament study had already explored part of this broad area. In the western part it had not explored, 139 held cells still improved. Another 111 previously unused buffer cells in the core gave **14.68 m → 0.104 m**. These are local comparisons to dated surface cells, not province-wide map accuracy.

## Boundaries and limits

- Plan coordinates, triangle connectivity, metric UV, submitted triangle and draw counts, and the [two continuous yellow lines and white shoulder edges](confederation-deck-paint.md) stay in place. The largest scene correction at an existing vertex was **15.29 m**. No extra renderer, texture transfer or per-frame grade fit is used. All eight original geometry owners must match one complete old or measured SHA-256 revision for the marking shader; mixed/unknown revisions retain the previous dash appearance.
- The nearest native panel ends protect the original exterior. Ten existing support instances change vertical scale and centre, not footprint, yaw or foot. Two of those need a small extra **hidden** top overlap to avoid showing daylight where the old cap meets the now-sloping visual underside. Independent clipping covered all 44 main and 21 approach cap surfaces; all main caps retain the original greater-than-8-cm **game-mesh overlap**. These are artwork joins, not actual structure or clearance measurements.
- At the shore-side crossing with the older low model, the visual correction ends. The final roughly **194 m**, land-end road height of **9 m**, terrain and all gameplay contact remain original. At the endpoint the played scene rendered ground at **6.76 m** (contact **6.44 m**); the 2020 road surface near it is around **12 m**. That inherited mismatch remains. Do not use this artwork for navigation, road safety, marine clearance or engineering.
- The survey did not show enough vertical evidence to place decorative lamp shafts. No lamp rows, signage, operating lights, vehicle positions or structural internals are inferred.

## What was visible in the game

At two genuine ordinary Chase frames **71.86 m apart**, 3,274 and 2,855 pixels changed; a fixed low oblique showed 51,797 changed pixels. In all three comparisons, zero changed pixels fell outside the old/new changed-face and support masks. Sorted submission order, counts, triangles and alpha matched. The game’s actual live frames matched the replay; restoring the model restored the original candidate pixels exactly. Numbers describe this renderer and these camera poses, not all hardware or a photorealism certification.

[Replay the source fit and inspect the four original downloads](../../tools/geodata/confederation-east-grade/README.md) or [rerun the native camera, complete mesh and cap checks](../../tools/qa/confederation-east-grade/README.md). Includes information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
