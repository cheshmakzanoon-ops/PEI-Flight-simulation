# East Kensington: mapped sidewalk

The East Kensington review departure adds a 112.67 m section of an
existing mapped sidewalk to the east street flyover. It follows an
unshifted section of one OpenStreetMap sidewalk alignment, and follows
the simulator’s existing piecewise terrain surface. It is not a
province-wide sidewalk update.

The mapping does not report the sidewalk’s width, surfacing, curb,
driveway treatments or street crossing. The unmarked 1.20 m matte
ribbon is a visual approximation, not a survey. No crossing or curb
was inferred. The neighbouring diagonal alignment is not rendered by
this update.

[Source alignment and Open Database License](../../data/odbl/sidewalks/kensington-east-1285029106/README.md)

## Scope

- East Kensington Gables Review departure, Standard Chase route.
- One compact mesh of 52 triangles. Its bounds and ground seating were
  checked against the existing ground geometry, not an elevation
  invented for this rendering.
- Existing road geometry, pavement material, building geometry and
  scenery remain in their original draw lanes. The new path draws only
  after the original ground and road do. If optional content does not
  qualify, the default scene still draws without the path.
- No Google Maps or other street imagery is included.

## Render verification

Two cuts from an ordinary, unsteered flyover verified that the optional
path loads and renders with the existing terrain, road, and buildings. A separate run
returned HTTP 404 for just the optional sidewalk module. The route
kept rendering the existing scenery without the path.

The before-and-after plates below use the same eye and game state in
each pair, at the original pixel size. A separate private test build
used opposing per-object color markers to check the 4× default
framebuffer with RGBA8 readback; the shipped build contains none of
those markers. The full frames contained 1,110 and 1,521 changed
pixels. Of those, 527 and 1,028 pixels outside the HUD were fully attributable
to the path and changed by at least 12 levels in one RGB channel. The original road contribution
counts did not change, and the protected building/road pixels and
pixels outside the new path were unchanged. This compares the visible
render at two moving views, not a hardware performance benchmark.

![Earlier pass, stock scene and mapped sidewalk](kensington-east-mapped-sidewalk-earlier.webp)

![Later pass, stock scene and mapped sidewalk](kensington-east-mapped-sidewalk-later.webp)
