# Queens inland meadow: original terrain in the live chase camera

![Two unmarked original chase frames over the wooded edge of the inland study area](stock-chase.webp)

These are the **original** Standard Scenery frames during the existing Queens inland meadow flight from the normal Dispatch screen. The image puts the two reduced, unmarked views side by side, without overlays or color grading. The 5.4-hectare study area is foreground-right rather than a new point of interest. It remains unchanged in the game; this records why the terrain proposal is worth testing, not whether the proposal improves the scene.

| Original first qualifying frame | Distance from spawn | Fully visible original role pixels | Independent whole projected pixel squares |
| --- | ---: | ---: | ---: |
| 127.656 sim seconds | 6.896 km | 29,221 | 28,918 |
| 129.589 sim seconds | 7.001 km | 27,763 | 27,514 |

A normal trusted Begin input started the flight. The weather, route, 90Hz steps, aircraft controls and stock Chase camera were unchanged. A detached fixture sparingly painted unscored transit to keep the software browser practical, but rendered all live frames near the two recorded times. These are not performance measurements.

The browser used WebGL2 at 1200 × 760, one physical pixel per CSS pixel, and verified four native samples. Only the one original signed indexed terrain draw was temporarily segmented at the 19 predeclared original parent-cell offsets. Its fully signed readout counts real visible raster samples; the independently clipped whole-pixel support is a different measure, calculated without occluders or padding. All four separately required parent roles passed at both exposures. The replay found zero markers beyond their actual projected owner, identified the normal neighboring terrain edge stitches, and verified exact unmarked/split-disabled/restored colors and alpha, with original draw order and texture bindings.

- [Original recorder receipt](stock-native-run.json) and [independent geometry and native readback receipt](stock-native-independent.json)
- [Frozen procedure and source](../../../tools/art/queens-south-trough/native/PROSPECTIVE.md)
- [Detached replay instructions](../../../tools/art/queens-south-trough/native/README.md)

No finer survey values or candidate geometry were viewed in this baseline. The study does not validate present ground heights, ready-to-ship physics, or navigational accuracy.
