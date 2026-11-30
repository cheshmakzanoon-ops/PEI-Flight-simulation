# McLean House Inn roof | detached joint study

16 Washington Street, Souris, PEI. This is the Second Empire residence, not the Matthew & McLean shop on Main Street. The existing roof workbench had two closed arched dormer cases laid over an uncut mansard bell. This bench pass uses the existing arches to cut only their two actual openings, shape their case cheeks to the old roof and retain the same glazing, painted trim, sill and hood. The main roof-and-case body is one closed mesh. The panes are solid backed glass, set about 116 mm behind the outside mouth; they are not transparent interiors.

![Same-camera CPU comparison](out/mclean-inn-matched-cpu.png)

## Compare the models

Open a pair of `.glb` files in any ordinary glTF viewer, or read the [true 3D section](out/mclean-inn-joined-section.svg) through the first dormer. Each pair and the offline plate share the same modeled frame, materials and generated shingle tile so the geometry change is isolated. The blue-green glass in the section is the existing physical glass plane, not a graphic applied to the mesh. The gold edge is a modeled 32 mm attachment strip. The outside silhouette intentionally changes very little.

| Model | Archived overlay | Joined |
| --- | ---: | ---: |
| Near | [936 triangles](out/mclean-inn-near-overlay-control.glb) | [1,176 triangles](out/mclean-inn-near-joined.glb) |
| Mid | [552 triangles](out/mclean-inn-mid-overlay-control.glb) | [688 triangles](out/mclean-inn-mid-joined.glb) |

The total triangle counts include the separate closed accessories. The structural body is 784 triangles near and 456 mid. Exact Float32 position welding found no open, non-opposed or non-manifold edges, and a single incident fan at every structural vertex in both models. It is one oriented, positive-volume body (Euler characteristic 2); caps and cheeks from the prior overlay are no longer inside it. Accessories are individually closed, not Boolean-unioned into the structure.

The two local arched cuts account for 2.190 m² / 2.180 m² of projected local chart area (near / mid). This is *not* a measured area of the real building. Independent forward/oblique rays hit the exact same glass first in all 114 near / 66 mid comparisons, now without the old hidden roof and blind back in the local window. All six original measured hip face position, normal, color, and course data are byte-identical before packing; an independent parser reconstructs their exact Float32 positions from all four binary assets. It also checks indices, binary layout, bounds and embedded texture, without a browser or a GL renderer. See [Geometry checks](VERIFICATION.json), [Binary checks](GLB-VERIFICATION.json) and [Offline comparison receipt](out/OFFLINE-PREVIEW.json).

## Source scope

The upper four-plane hip was already fitted to 2020 [NRCan CanElevation airborne LiDAR](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) ([Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada)). In the archived Q807 write-up, 460 selected returns had a 0.028 m median and 0.091 m 90th-percentile residual against the fitted planes within the same survey. The fixed 23.8 m level is an analytical cut, not an eave observation. This pass does not fit or move those planes.

The [Canadian Register of Historic Places entry](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=18476) and archived historic front/side photographs informed the curved lower bell and twin arched dormer profile. That is interpretive evidence, not surveyed dimensions, siding, placement or orientation; no photograph or third-party map pixels occur in these assets. The shingle PNG is an original repeating texture shared by the control and candidate. Roof-only authored assembly, no foundation, terrain, east sunroom, west additions or app imports. In the prior detached principal study, preserving the existing measured hip would leave its illustrative foot about **1.36–1.76 m above the relevant terrain**. Grounding and locating that assembly are explicitly unresolved; do not lower the hip to hide this.

## Repeat the bench checks

From this isolated folder, use the pinned local Three.js/TypeScript dependencies and Node 24. The optional CPU comparison additionally uses pinned NumPy and Pillow. Nothing needs a live app or data connection.

```sh
npm run -s typecheck
npm run -s verify:geometry > VERIFICATION.json
npm run -s emit
npm run -s verify:glb > GLB-VERIFICATION.json
npm run -s preview
sha256sum -c SOURCE.sha256
sha256sum -c ARTIFACTS.sha256
```

The files here are art/engineering evidence, not a flight build or validated game performance. No player-route or world-placement result is implied.
