# East Point · one measured village roof

Choose **East Point · lighthouse pass** in Standard, begin in Chase and look left of the nose as you reach the village. The western building of a studied pair now has a ridge and two sloping faces instead of the inherited flat cap. **Use original flat roof** in Dispatch restores the old geometry; **Use Standard roof form** restores the new one. These are virtual viewing options, not navigation instructions.

![Two measured comparisons during the same normal lighthouse approach](east-point-village-roof.webp)

## Why one roof, not two?

The [original 1 m national elevation-mosaic study](../../tools/art/east-point-measured-roofs/) addressed twelve specific footprint records. Two passed its four-way spatial roof-shape comparison. The [separate closure study](../../tools/art/east-point-measured-roofs/rim/) solved how to join each sloping cap to its original walls and footprint.

For Standard the two fixed shapes also faced a [new preregistered test](../../tools/geodata/east-point-village-roof/protocol.md) against the original **2020 PEI** laser returns. No plane was refitted, shifted or scaled. The source was the [NRCan PEI 2020 point cloud](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/PEI/Prince_Edward_Island_2020/pei_2020_478000_711000.copc.laz), in the original NAD83(CSRS)/UTM 20N horizontal coordinates. The national mosaic documents CGVD2013; the check does not invent a vertical shift or assert a second acquisition year.

| Exact footprint in q1333 | Selected 2020 first returns | Populated 1 m interior bins | Median absolute error: flat → pitched | P90: flat → pitched | Standard |
| --- | ---: | ---: | ---: | ---: | --- |
| 49, western | 423, all classified building | 86 (47/39 on either side of ridge) | 0.924 → 0.120 m | 1.498 → 0.239 m | Include |
| 48, eastern | 521, including 519 classified building | 104 (54/50) | 1.031 → 0.102 m | 1.723 → 0.665 m | Keep flat |

The independent check required P90 below 0.650 m as well as sufficient two-sided coverage and median improvement. Row 48 missed it; a good median is not a substitute. These numbers compare per-cell median residuals at least 1.5 m inboard. They do not measure every eave, model any window opening or describe a present-day building survey. See the [source receipt and range hashes](../../tools/geodata/east-point-village-roof/named-2020.json) and [replay instructions](../../tools/geodata/east-point-village-roof/). The [older optional two-roof preview](east-point-roof-rim-preview.md) remains a distinct study.

## Runtime and visible scope

The regular q1333 building tile streams first. A delayed, missing, corrupt or stale optional source leaves the original visible. Admission checks the tile bytes, owner, ordinary material, transform and all six original attribute streams. The accepted replacement touches only row 49: 16 old triangles become 26 wall and 24 roof triangles, **34 additional triangles in the existing draw**, no added texture or material. The old and new culling bounds match. The other 221 buildings, including row 48, keep their original data byte-for-byte. The original stays available until tile eviction; the candidate holds 592,410 bytes of vertex attributes (no claim of zero memory cost).

The lower walls retain their original vertical planes, wall feet, window material and interpolated UV coordinates; cutting the triangles at the measured eaves does not make them pixel-identical. On the two same-moment, unsteered Chase views, 713 and 894 RGB pixels changed, all inside row 49's original or measured visible surface. Of 651 and 901 pixels fully marked as lower wall in both states, 26 and 6 differed by more than two channel levels (maximum 21 and 6). An [independent triangle and ray replay](../../tools/qa/east-point-village-roof/independent-score.json) placed all changing pixels inside row 49 without screen padding. At those 32 stronger lower differences, five rays per pixel met the same old vertical wall plane within 0.187 mm. The existing generic window pattern can be trimmed at the new eave. Nobody surveyed those openings or finish here. All frame alpha and every exterior pixel remained exact. At 446.33 m travel the tile was still submitted, but this change affected **zero pixels**.

The original production shader, depth order, neighbouring ground, lighthouse, shoreline, vegetation, shadows and flight/contact code are not replaced. They are not finer geographic evidence for this roof. [Same-frame raw-image replay and controls](../../tools/qa/east-point-village-roof/) include the real delayed-stock draw, the two normal flight frames and the out-of-view negative. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

A separate [six-way compatibility replay](../../tools/qa/east-point-village-roof/switches.json) exercised both directions of the Dispatch switch, the original paired-roof and fitted-wall studies, and their deliberately incompatible combination.
