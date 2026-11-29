# Dalton Hall · detached exterior study

An original Three.js architectural study of Dalton Hall at the University of Prince Edward Island. This is a production art source, not a finished full-perimeter building or a playable simulator change. Normal departures retain the existing geometry. A separate [optional campus pass](../../../docs/qa/dalton-campus-roof-preview.md) contains only the measured main roof, not the exterior shown here. The study contains no downloaded imagery or photo textures.

![Study of the Heritage Quad facade](quad-daylight.webp)

![Elevated view of the hip and dormers](hip-daylight.webp)

## Evidence and model boundaries

- The main hip uses the signed original q1200031, row 112 outline and a paired 1 m DSM and DTM window from Natural Resources Canada. The shell retains its 31 original lower toe elevations. The roof is modeled with four continuous planar facets.
- On 86 spatially reserved cell centres from the same raster product, the measured main hip lowers the absolute roof error from 1.64 to 0.15 m at the median, and from 3.28 to 0.74 m at the 90th percentile. This is a bounded same-product validation, not an independent site survey. The five dormers are authored; with them included, the 90th-percentile result on those same cells is 0.85 m.
- The Heritage Quad-facing WSW elevation derives its visible silhouette from public campus reference photographs. The dormers, splayed bays, brick, slate, stone surrounds, steps, and railings are original interpreted geometry and procedural finishes. The oriels and entry steps project beyond the underlying plan. The other elevations remain schematic. Future work includes the east and end elevations, more accurate window profiles, and a verified, unobstructed in-game mount.
- The review views show an isolated model under studio daylight, not an actual flight or lighting benchmark. Detail meshes are merged into five opaque material lanes. No changes to Standard lighting, navigation, collision, streaming, or app bundles.

The [Heritage Quad ground and entrance study](quad/README.md) adds an independently measured terrain crop and mapped paths to the studio. It remains separate from gameplay.

## Reproduce

From the repository root, install the pinned project dependencies. `npm test` verifies the shell, all 86 reserved samples and the authored detail budget. To open the isolated studio on localhost, run:

```sh
npx vite tools/art/dalton-hall --host 127.0.0.1
```

Use the default quad view, or add `?pose=hip&light=directional`. Provenance, exact cell window fingerprint, and original editorial capture hashes are in [evidence.json](evidence.json).
For an optional direct replay of the public source window, run `python3 tools/art/dalton-hall/verify-source.py` with GDAL Python bindings, NumPy, and access to NRCan’s public rasters.

## Source credits

- Natural Resources Canada, [CanElevation HRDEM, high-resolution elevation model](https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b). Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The signed building atlas is documented in the main project’s world source inventory.
- University of Prince Edward Island: [Dalton Hall and its materials](https://www.upei.ca/about-upei/visit-the-campus/dalton-hall), [Heritage Quad photograph](https://www.upei.ca/communications/news/2023/04/message-vpar-students-updates-return-class-information), [leaf-off view](https://www.upei.ca/student-affairs), and [campus map](https://files.upei.ca/map.pdf). References only, no source image copied into this project.
- [Canadian Register of Historic Places: Dalton Hall](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=5898&pid=0), used for form and material descriptions.
