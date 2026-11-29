# A measured ridge in Charlottetown

In Standard Dispatch, choose **Charlottetown · northern rooftops**, then **Begin flight**. The aircraft starts southeast of the site on a fictional sightseeing route. Just left of the nose, above the surrounding trees, a long buff-coloured roof falls toward the upper windows instead of ending in a flat cap. This is a change to the normal scenery, not a detail that requires a special camera or a debug switch.

![Two native Chase views comparing the former flat roof on the left with the lower eaves and diagonally pitched roof on the right. Trees obscure part of the house in both versions.](charlottetown-north-roof.webp)

*Matched game frames, not reference photos. The second row is 69.44 m farther along the same flight. The crops are enlarged with nearest-neighbour sampling so individual original pixels can be inspected.*

## Why this particular building?

The existing government building outline has 16 corners and covers 392 m² in the source projection. Two planes fitted to 2020 Natural Resources Canada laser returns produce a single 37.94 m ridge inside the footprint. They replace the original roof and meet the existing walls. Gentle asymmetry in the slopes and the slight difference in height at the ridge ends come from the fit, not an artist-selected pitch.

| Independent check after fitting | Before | Measured envelope |
| --- | ---: | ---: |
| 78 withheld one-metre cells, 90th-percentile absolute vertical error | 0.76 m, fitted flat baseline | 0.32 m |
| Same cells vs a tilted baseline | 0.67 m | 0.32 m |
| 330 interior surface-model pixels vs the actual old game roof | 1.45 m | 0.52 m |
| Perimeter: 54 supported bins / 392 separate edge returns | Not used to fit | 0.29 m, 90th percentile of absolute bin medians |

The native point cloud and 1 m surface model represent **the same acquisition**, not two independent surveys or confirmation of the present-day roof. Median error against the raster was 0.13 m, but the worst pixel was 1.67 m. The ground under the centroid agrees to 0.07 m; the largest discrepancy at an original wall corner is 0.32 m. No chimneys, skylights, roof finish, occupancy or building identity are inferred. Surrounding buildings and trees are still the existing game scenery.

The screen examined 45 previously unassigned, fully covered, flat-cap outlines in this Charlottetown tile and 68 in a Souris waterfront tile. Only this one passed every stage. Another Charlottetown shape had six adjacent large residuals in the surface model and stayed unchanged. The last Souris candidate missed along nine connected perimeter bins and also stayed unchanged. The [machine-readable results](charlottetown-north-roof.json) distinguish those holds, the original training-flat baseline and the real in-game cap.

## In the renderer

The signed building archive, compressed tile, source row, original perimeter order and local ground must all agree. If any check fails, Standard keeps the original building. No photo textures, extra scene objects, extra draw calls or new runtime source requests are needed. The tile gains **20 triangles**. All seven attributes belonging to neighbouring buildings are byte-for-byte unchanged.

The original wall widths, UV phase, and fitted window rows stay in place below the new eaves. This is not a new façade. The lower roof can physically clip an upper casing; the dark glazing at one upper corner is trimmed by about 1 cm. In the two recorded ordinary Chase views, 642 and 1,524 actual image pixels changed. All were inside the visible old/new building masks and the separately projected footprint prism. Out of 325 one-pixel-eroded first-storey wall samples, 320 differed by at most two levels per channel; the maximum difference on the 163 deeper samples was three. The original material, sky texture, ordered draw queue and alpha remained intact.

### Sources and replay

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Sources: Natural Resources Canada [lidar point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947), [High Resolution Digital Elevation Model](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995), and the simulator’s registered [Automatically Extracted Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6). The original [frozen method](../../tools/geodata/tignish-roof/README.md) describes the three spatial partitions, weathered-edge reservations and fail-closed gates.

To reproduce the two-town screen from the full public point clouds, rerun the [registered roof-envelope batch tool](../../tools/geodata/roof-envelope-batch/README.md). It includes the four native 1 m raster windows, the old fitted-town mesh exporter, and the exact held verdict for the second apparently plausible Charlottetown roof.

With the repository's locked npm dependencies and Python Playwright, NumPy, Pillow and SciPy installed, replay the ordinary route in a private output folder:

```sh
python tools/qa/tignish-neighbour-roof/replay.py --case charlottetown \
  --repo . --out "$(mktemp -d)" --chrome /path/to/chromium
```

The replay borrows the existing fitted material and its sky map, substitutes only the signed building geometry at the final Three.js draw call, and restores the exact normal frame before flight advances. Neither the capture hook nor its diagnostic materials ship in the game.
