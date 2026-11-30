# V2 envelope treatment in actual Georgetown flight

This **detached flight comparison passed** its original geometry, native
pixel, and independent 1× art checks. It is not part of the playable release.
The original Georgetown departure and ordinary Chase were flown on a genuine
Begin without steering. The renderer compared old and proposed walls within
the same actual animation frame, avoiding camera, load or weather differences.

[323 m before / after at native 1×](flight-320-pair-1x.png) ·
[501 m before / after at native 1×](flight-500-pair-1x.png)

| Actual distance | Whole pixels attributed to the old selected surfaces | Strong changes (>3 RGB codes) |
|---:|---:|---:|
| 323.320 m | 32,148 | 30,824 |
| 501.324 m | 35,480 | 34,085 |

Both views share 24 independently qualified original geometric building rows,
18 of them with strong changes, spanning the three distinct geometric form
families. The physical old school treatment and church exterior keep their
original opening and roof roles (13 actual church draws in both); roads,
terrain, the airplane, camera and canopy are unchanged. Zero-gain and
all-zero-carrier arms match the original exactly. Repeated treatment and the
restored original also match exactly; alpha and exterior RGB changes are zero
inside the frozen whole-pixel eligibility check.

The output no longer uses one repeating window grid across every shape.
Taller volumes have a legible base and cornice, smaller houses read with
more wall between openings, and low elongated façades look different from
tall blocks. The new materials are noticeably lighter on some old walls.
Geometry, colors, cladding, windows and real building use were not surveyed.
This does not establish performance, broad world visibility, motion stability,
or photorealism. A separately armed player version still needs real load,
moving-frame, existing peers, device cost and original-view fallback tests.

[Producer comparison](ORIGINAL-COMPARISON.json) ·
[Independent full-aperture replay](INDEPENDENT.json) ·
[Presentation crop provenance](PAIR-CROPS.json)

The exact raw 1× archive, kept outside the player bundle, has SHA-256
`c6714cad84bf233d7fae121c61b6886641a48f77dd946c54a63a0dda9cb1f566`.
The paired crops contain unrescaled native RGB pixels; only the label band
and gap are added. The raw controls cover all eight arms per view.
