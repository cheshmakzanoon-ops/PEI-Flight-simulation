# Elmira passenger station in flight

Choose **Elmira · passenger station** in Dispatch. Leave the aircraft level in Chase view and look just right of the nose. The old stock gable has been replaced by the station’s hipped roof and raised, track-facing dormer. This is a visual change to one Kings County building, not a reconstruction of the entire railway museum.

![Two ordinary Chase comparisons and a separately labelled low track-side comparison showing the previous roof beside the measured replacement](elmira-station-flight.webp)

The left column shows each camera’s surroundings. The first two rows are ordinary, neutral-control flight, 63.6 horizontal metres apart. The third is a fixed low camera in the same scene to inspect the roof junction; it is **not** a third flight frame.

## What was measured

The live roof keeps all 36 triangular upper faces of the [sealed CanElevation roof study](../../tools/art/elmira-station-study/roof/README.md), in the same order, with the same local coordinates and world position. The footprint identifies the Elmira passenger station (206.828 m² in the frozen source coordinates), not the museum’s mailing-address point or a neighbouring structure. The original survey comparison recorded 169 of 169 hits and a worst per-region 90th-percentile absolute error of 6.94 cm. Those results carry forward because the entire measured upper surface is identical. They are **not** a new LiDAR acquisition or a new blind point test.

The prior rectangular walls and two gable ends rose above the measured eaves. The revised shell keeps the four original foot corners and lower wall planes and clips the old upper body at 39.50 m in the simulator datum. A narrow band joins those walls to the uneven eave. Six vertical triangles close four short discontinuities between the dormer and main roof, totalling 3.754 m². The largest required height is 1.110 m at the track-facing end and 0.264 m at the eastern cheek. Only the exterior needed to close the measured geometry is inferred; original shingle colour, relief and small board lines are an artistic finish, not sampled photographs.

The survey source is [Natural Resources Canada’s CanElevation point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947), under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The footprint and height evidence relate to the same 2020 acquisition. The [earlier station and joinery study](elmira-railway-station-study.md) identifies the 1912 station and its documented character. The stock lower façade and its repeating windows remain approximate. The separate hand-authored brackets, sash and eaves are not mounted. The platform, track, collision and soil are unchanged; the earlier eastern turf check found the visual ground about 0.217 m too low at its median. This release does not establish a surveyed wall line, finished platform height, or operational route.

## What the frame comparison found

| View | Changed RGB pixels | Changes outside both old/new station silhouettes | Shared fully opaque lower-wall samples, with RGB difference greater than 2 levels |
| --- | ---: | ---: | ---: |
| Chase, first | 1,570 | 0 | 4 / 849 (largest difference 29) |
| Chase, second | 3,846 | 0 | 7 / 1,868 (largest 3) |
| Fixed low track-side diagnostic | 114,110 | 0 | 443 / 74,846 (largest 19) |

The unaltered camera frame and its restoration matched exactly. All alpha was preserved. The lower wall’s geometry, role and UV relationships are conserved below the cut, but it is retessellated: some of its existing procedural window edges shade differently. The lower framebuffer is **not** byte-identical. The rest of the building tile retains all six original attribute arrays before and after the selected row, and the normal-flight comparison found no changed pixel outside the combined station masks.

The new shape costs **one draw and 72 net triangles** while this station is visible. Two original 256px texture maps use 63,854 compressed bytes, downloaded only for the authenticated tile. The game draws the original 284-building tile without waiting for either finish download. If the source, optional finish, or registered geometry fails verification, the existing gable remains. No extra terrain, flight or contact data are loaded.

[Original-source and geometry replay](../../tools/geodata/elmira-station/README.md) · [Native flight replay and limitations](../../tools/qa/elmira-station/README.md) · [Frame hashes and alpha/geometry controls](../../tools/qa/elmira-station/native-receipt.json)

The later [lower track-facing wall baseline](elmira-siding/) isolates the current three flat wall faces without changing the visible shell.
