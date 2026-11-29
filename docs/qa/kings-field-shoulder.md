# A field shoulder in Kings County

One 2.56 ha cultivated field now has a broad rise under the existing **Kings County · fields low pass**. In Chase view, look left of the aircraft about four to seven simulation seconds after launch. The new terrain casts no new painted shadows: the difference comes from the shape of the ground under the same imagery and light.

**To fly it:** select that departure in Standard and wait until Dispatch says **historical terrain and aircraft ground contact ready**. Click **Begin flight**. Starting earlier flies the original terrain and original contact for that entire flight. Use the supported URL `?departure=kings-fields&stockKingsFieldShoulder` to deliberately keep the original. Other departure selections and alternate scenery comparisons do not request this ground.

The images below are the earlier *detached visual* test of the same measured mesh, not a photograph or a screen from every device. The [playable integration and its native checks](../../tools/art/kings-field-shoulder/standard/) are separate.

![Two unamplified pairs from a normal Chase flight over the original game surface versus a more gradual raised field shoulder](kings-field-shoulder.webp)

## From survey to terrain

The [NRCan High Resolution Digital Elevation Model](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995) supplies the [named 2020 Prince Edward Island 1 m bare-earth raster](https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/PEI-Prince_Edward_Island_2020-1m-dtm.tif). A coarse 16 m layer identified a candidate area, not the final surface. The final mesh uses 1,457 elevations selected on a fixed four-metre lattice. Native raster positions are EPSG:3979 and vertical metres refer to CGVD2013 in the project metadata. No terrain contrast, vertical offset or artificial exaggeration was fitted afterward.

Fifteen preselected 12 m squares and a six-metre buffer around them were withheld from the author. A separate [NRCan point-cloud product](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) from **the same survey campaign**, not an independent season, provided 3,405 qualifying ground returns. Each of the 1,850 occupied metre cells counted once; all nine terrain cells were represented. Compared against those measurements:

| Absolute height difference | Original terrain | Measured geometry |
| --- | ---: | ---: |
| Median | 1.003 m | 0.094 m |
| 90th percentile | 1.348 m | 0.276 m |

These are pooled errors, not a per-cell guarantee. Inside the full-strength area, a continuous 13,258 m² is more than 0.60 m above the original. The entire nine-cell scope is about 2.56 ha. The sixteen original, unsplit boundary edges are preserved. An initial attempt changed the true geometry within the intended 2 m strip and was rejected **before** any withheld laser points were read. The corrected mesh preserves the inherited edge values; maximum roundoff of the actual replacement faces against the original plane in that strip is under 0.95 micrometres.

## What the renderer showed

Two genuine, neutral Chase frames use the ordinary Kings fields departure, at 3.99 s and 6.98 s. Each pair replays the same camera and scene with the original surface, measured surface and independent owner controls. No artificial camera, filters or lighting were used to magnify the result. The change is subtle:

| Flight time | RGB pixels changed | Over two channel levels | Largest channel change |
| ---: | ---: | ---: | ---: |
| 3.99 s | 7,131 | 1,640 | 7/255 |
| 6.98 s | 14,813 | 3,590 | 7/255 |

Every changed pixel fell inside the projected old-or-new terrain triangles, without a padded screen boundary. The original ordinary frame and its restored repeat matched byte-for-byte; alpha and draw order did not change. Eighteen triangles became 5,560, while the tile remained a single draw. Its vertex/index payload grew by 121,988 bytes. Keeping both geometries for rollback would retain 1,240,260 bytes of such payload, exclusive of drivers and temporary buffers. This is **not** a frame-rate benchmark.

## Why drawing the ground alone was not enough

The original terrain collision surface sat more than a metre below this mesh at 3,681 sampled positions. Simply moving the visible ground would have let the aircraft sink into it. The game now uses the actual measured triangle height in the central area, blends only the inherited physical offset through its transition, and keeps the original floor at the rim, in water, on runways and outside the field. It does not alter the flight solver.

Dispatch checks the original terrain, material, neighbours and foliage before arming this one flight. A late download cannot switch an aircraft already in the air. If the source changes at height or well outside the field, the flight returns to the original terrain without rearming. If a fault is detected before the next paint while the landing gear could reach changed ground, the simulation holds and asks the pilot to return to Dispatch instead of advancing against a different surface. A diagnostic failure after a frame has already been submitted cannot retract that image.

The [original native terrain comparison](../../tools/art/kings-field-shoulder/native/) and the [controlled flight-step rehearsal](../../tools/art/kings-field-shoulder/physical/) are historical, detached protocols. For their render instructions, use the linked pre-release checkout; for the playable build, use the [current player-path replay](../../tools/art/kings-field-shoulder/standard/).

Historical recreational scenery, not current field conditions or real navigation. Government of Canada source data: [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
