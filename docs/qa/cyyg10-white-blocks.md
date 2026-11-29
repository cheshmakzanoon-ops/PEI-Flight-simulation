# Charlottetown · the crosswind runway's paired white blocks

In Standard Dispatch, choose **Charlottetown · runway 10**. Use the normal in-game throttle and watch the two broad white rectangles farther down the eastbound strip. This is a virtual sightseeing start. The geometry is an interpretation of **2020** observations, not current airport condition or navigation information.

![Two actual Chase comparisons: the earlier narrow white pair and the wider dated pair farther along the simulated runway](cyyg10-white-blocks.webp)

## What changed

The old scenery repeated the same 36 m long, 8-texel-wide pair at station 225 m at *all* six runway ends. The accepted pair on the existing **10 end only** is about 45 × 9 m per block, from simulated station 299 to 344 m. Both rectangles now sit where the historical evidence supports them. The runway's centreline, edge lines, threshold stripes, designators, reciprocal end, width, elevation and flight/contact code were not redrawn or moved. The opposite ends keep their generic markings: the study does not establish their real-world absence or current accuracy.

The artist did not lift a photograph into the game. A fixed scan of [NRCan's CanElevation point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) tested all six ends. The larger pair alone passed. Across its two blocks, all 308 held 1 m interior cells were brighter than the 80th percentile of nearby pavement from the same flightline. A separate [2020 GeoPEI aerial reference from UPEI and the provincial government](https://projects.upei.ca/geolab/resources/pei-map-resources/aerial-photo-surveys/) visibly corroborated both shapes; its pixels were not used for fitting or texturing. A second, smaller pair did not resolve across its whole width, so it is not included. See the [six-end register and complete source replay](../../tools/geodata/cyyg10-white-blocks/README.md).

## Why the drawing stays local

An early experiment changed the paint atlas itself. Its generated mipmaps allowed ten tiny changes well beyond the intended area in one real ground-roll frame. That version was rejected, not published.

The shipped path leaves the original 384 × 2,048 texture, opacity, trilinear mipmaps and anisotropy alone. Only the existing crosswind ground material, and only on tiles intersecting the intended area, can replace paint. It samples the original verified asphalt and white colours. Two small areas around the generic marks can return to asphalt; the dated blocks are drawn from the metric rectangle coverage of the actual ground fragment. Corrections never extend more than 3 m longitudinally or 1.25 m across the old or new block boundaries, and the close treatment fades back to original appearance when a screen pixel covers too much ground. Historic, diagnostic and incompatible configurations stay stock; the ordinary `diagnostics` readout itself is allowed. A failed source/atlas or colour check leaves the old appearance. No extra runtime texture, mesh, draw call or external imagery request is needed.

## What the renderer actually showed

| Ordinary rolling Chase view | First | Second |
| --- | ---: | ---: |
| Along the simulated runway | 136.67 m | 207.39 m |
| Actual game speed | 22.67 m/s | 28.33 m/s |
| Genuinely changed native pixels | 763 | 5,109 |
| Changed by more than two RGB codes | 748 | 5,074 |
| Real changes outside independent physical receiver bounds | 0 | 0 |
| Draw calls, old and new | 232 | 232 |

These are two whole game frames 70.72 m apart under normal controls, not relocated cameras. All alpha, the ordered scene submissions, and the restored ordinary image remained identical. A second calculation clipped the actual emitted N112 terrain triangles to the four bounded regions: every real changed pixel intersects that support without extra screen padding. The painted diagnostic mask itself has a few antialiased edge pixels; it is not being substituted for the stronger independent result.

At the exact camera that had exposed the ten old artifacts, every one now stays unchanged. A reverse-end 28 observation showed no framebuffer change at all. In a separate run the actual original shader program and the shipping shader's stock fallback produced identical 1,080 × 640 framebuffers; the bounded art changed 4,981 pixels in their shared frozen view. These are appearance and isolation checks, not a device performance or aviation benchmark. [Native receipts and reproduction instructions](../../tools/qa/cyyg10-white-blocks/README.md).
