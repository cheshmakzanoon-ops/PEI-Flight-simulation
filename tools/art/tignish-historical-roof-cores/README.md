# Tignish: three bounded historical roof cores

These are three separate, loadable GLB models of historical roof
interiors, developed from the [fixed 2020 pitch screen](../../geodata/tignish-q22301-historical-pitch/).
They are not three finished houses. The roof perimeters and wall
connections were not established, so the specimens have open edges and
no placement in the simulator.

| Nominal original roof row | Open interior plate | Asset |
|---|---:|---|
| 48 | 87.5 m² | [GLB](specimens/models/tignish-48-historical-roof-core.glb) |
| 354 | 70.0 m² | [GLB](specimens/models/tignish-354-historical-roof-core.glb) |
| 371 | 36.0 m² | [GLB](specimens/models/tignish-371-historical-roof-core.glb) |

Each asset has two distinct slopes and one exact ridge seam, 8 vertices
and 4 triangles. The horizontal coverage test retained held location
groups independently from the relative pitch fit. It is not a new
vertical residual measurement: the historical height errors apply to
the parent roof model, not this selected rectangular extent. The model
files have no stored world transform, absolute elevation, actual roof
color or material claim. Source row labels remain in the metadata and
can be joined back to the source map.

Another pitch fit, row 262, did not qualify for a continuous central
rectangle: the nearest measured locations in two essential cells were
too far away. No fourth model was made. Rows 90, 237 and 573 remain
unchanged, and this archive does not affect day-to-day gameplay.

[Exact source, predictive limits and replay](specimens/README.md).
The [three model files](specimens/models/) are actual Three.js-readable
binary models. Their signed source includes no original imagery or
point cloud payload.

[Independent binary geometry check](TIGNISH-3-CORE-NATIVEFREE-INDEPENDENT.json).
To replay it without the survey or browser, run
`python3 -B check_tignish_core_glb.py specimens` with NumPy from this folder.
