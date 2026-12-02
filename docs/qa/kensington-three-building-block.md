# Kensington: three-building frontage study

The close Kensington inspection flight adds 20 recessed windows to three
existing building models around the same intersection. Narrower openings,
painted frames and grouped window spacing replace the uniform grey
rectangles on the selected faces. The window recesses have 3D jambs,
frames and interior panes; their exact arrangement and finish are
illustrative. No buildings have been identified as particular properties
or businesses.

The [Victorian house frontage](kensington-victorian-frontage.md) remains
unchanged. This pass keeps the old footprints, roof lines, pavement and
terrain. It does not identify actual street or shop markings, add a curb,
or change the aircraft or ground contact.

## Scope

Run the local player at
`http://127.0.0.1:<port>/?departure=kensington-victorian-close-review`
in Standard Chase at 1200×760 with a device-pixel ratio of 1. The extended
frontages are only offered during the short, tested camera corridor. The
hosted player and other routes keep their previous scenery.

The option uses the same building draw with 400 extra triangles, no
additional texture, and no draw for each window. Unavailable optional
art keeps the previous /331 finish. The draw and geometry counts do not
constitute a hardware performance benchmark.

## Rendering checks

The before and after images below use the same naturally advancing Chase
camera at each of two points in the approach. They are 1:1 browser
readbacks, cropped without scaling or color adjustment. The upper image
in each pair keeps the prior Victorian frontage; the lower image includes
the three added finishes.

[First approach view](kensington-block/matched-flight-1.webp) ·
[Second approach view](kensington-block/matched-flight-2.webp)

The matching test compared the original finish, the new flat pigment,
and the modeled recesses separately. It verified that the remodeled
windows added detail beyond paint alone, that the original scene returned
when the enhancement was disabled, and that the series did not change
the protected buildings, HUD, ground or road. The final narrow lip at
each opening preserves coverage where a window meets the retained wall.
The check covers the resolved browser frames, not all GPUs or each
hidden multisample value.

A separate marker-free module-denial flight returned one 404 for the
optional artwork. Both recorded frames retained the previous Victorian
finish and original street with no retry during the observation window.
The environment still needs work on road markings, terrain contact,
roof forms and surroundings. This is not a province-wide scenery release.
