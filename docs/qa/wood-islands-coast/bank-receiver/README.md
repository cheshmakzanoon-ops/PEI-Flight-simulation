# Wood Islands | Which bank faces are actually visible?

Fine details on the wrong scenery would make the low pass less realistic. This test identifies the exact old faces on screen before proposing a new slope.

![Unchanged native stock colour, then source primitive membership at the same native resolution.](old-bank-quad-ids-1x.png)

Left: ordinary scene, unmarked. Right: the actual 4× sample counts for the old bank, decoded into **blue = 200, gold = 201, rose = 202**, charcoal = everything else. Fractional colours at the edge correspond to mixed sample occupancy. The right half is a diagnostic, not an in-game material.

| Old source face (six positions each) | Samples at +280.677 m | Fully covered pixels |
| --- | ---: | ---: |
| 200 | 4,802 | 1,162 |
| 201 | 867 | 159 |
| 202 | 20,860 | 5,123 |
| The other 220 faces | 0 | 0 |

The original, independently identified opaque curtain received a temporary color marker calculated from actual native `gl_VertexID / 6`, separately for each face and for the full complement. At every pixel the four disjoint classes sum exactly to the original 26,529 bank samples. The unmarked old shader and all other visible actor inputs were retained; no texture, measured grade, candidate terrain or new bank art was applied. At +329.636 m the fixed aperture contained zero old-bank samples in this run. The true departure exit at +643.785 m restored exact stock, including every probe. [Numerical receipt](primitive-receipt.json) · [Capture hashes](primitive-capture-digests.json).

## What to model next

The height evidence points to a **shape problem**, not just a texture problem. The prospective interior is restricted to an old-dry source domain that excludes the unresolved 0–4 m shoreline fringe and preserves ambiguous overlap as stock. [Read the decision and required renderer/contact checks](RECEIVER-ACCEPTANCE.md). The [candidate grid addresses](dry-interior-candidate-cells.bin) are a small diagnostic table, not a mesh or a released geometry change.

The [source-domain results](SOURCE-DOMAIN.json) use the original 2021 Statistics Canada-derived coast classifier and the retained Natural Resources Canada 2020 1 m terrain/surface window. The WDD1 address header, per-face counts and raw-input hashes are in the same result. A negative CGVD2013 terrain value is **not** evidence that a point is water. No photographs or external map imagery are present here.

## Recheck

The native raw capture is required for the optical scorer (receipt SHA-256 **cc1009535cc6a7ef1306d7f81e58ee2057533219917208d6cf19b2064b6fb2f4**); the compact record does not substitute the earlier CPU ray prediction or a synthetic rendering.

```sh
python3 score-id.py /path/to/native-quad-id/receipt.json
python3 draw-native-quad-map.py /path/to/native-quad-id/receipt.json /new/bank-map.png
```

These two commands need NumPy and Pillow. To reproduce the independent map-space analysis, use Python with GDAL/OSR and NumPy. Point the last two inputs at the retained real ordinary GPU data directory (original position/linked material files) and the dated source window directory (DTM, DSM, corrected source profile receipt). No browser or downloads are used by this calculation.

```sh
python3 source-domain.py . /path/to/simulator /path/to/ordinary/native-paired /path/to/dated-window /new/dry-interior-candidate-cells.bin
```

The final optional output must not already exist. A different source candidate, overlapping register or absent fingerprint is not permission to reuse the address list.

### Why adding a terrain patch is not enough

The [native terrain intersection and weld replay](GRADE-HOLD.md)
compares the entire retained source domain and the stricter subset
whose four dated corners are at least 0.25 m above the simulator's
sea plane. Even on that stricter subset, **343 of 393** exposed
boundary vertices miss the original ground by more than 1 m. Most
surveyed triangles would be buried by the original terrain if just
added. This is not solved by layering a new material.

A separate [optimistic local movement bound](relief-limit.json)
locks the boundary to the old drawn surface and caps changes in the
correction between adjacent source vertices at 0.08 m per metre.
Even if each remaining vertex could choose its best legal correction
independently, the test still leaves **4.18, 4.67 and 4.41 m** absolute
P90 mismatches for the three narrow patches. This is a bound under
stated design assumptions, not a local slope code or a surface fit.
A larger joined support and distinct water-coverage test are needed
for the shape itself.

Run the bound with GDAL, NumPy and SciPy using the native V3 capture
directory (with the old terrain position and index buffers) and the
dated source window:

```sh
python3 assess-relief-limit.py /path/to/ordinary/native-paired /path/to/dated-window
```

The [measured terrain geometry workbench](../../../../tools/art/wood-islands-measured-bank/)
renders the respective shapes in Three.js with the same neutral finish
and the original flight camera. It is a detached visual check, not
an installation or permission to change the old wet/dry classifier.

The subsequent [joined terrain workbench](../../../../tools/art/wood-islands-joined-bank/)
verifies exact outer edges and isolates the atlas and depth-only sea
rules in matched native-size views. It keeps the original wall in each
arm and does not install a game patch.
