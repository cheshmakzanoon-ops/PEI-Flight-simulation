# Route 245 · road-to-field contact at Green Bay

This original TypeScript/Three.js road study fits one 195 m section of the existing
Route 245 ribbon near Green Bay to the precise surrounding terrain triangles.
It does **not** change the playable map, any other roads, flight or ground-contact
physics, camera, road width or marking, pavement textures, or source imagery.

The project’s [National Road Network manifest](../../../public/world/roads.json)
pins PEI edition 22_1. An independent rebuild of all 19,465 published records
reproduces the original road bytes. Record 10,046 is a paved collector, not
a bridge, on the dated route 245 geometry. It does not establish today's
road condition. The renderer still works in its local metric coordinate
system. Contains information under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

| Geometric check | Detached result |
| --- | --- |
| Original clearance over submitted ground facets | 0.039–1.009 m |
| Seated core, excluding original-height transitions at both ends | 0.062 m, error below 0.002 mm |
| Road triangles and unchanged neighbour connections | 14 → 78, 94 matching interior edges, both original end edges exact |
| Maximum change to the XZ boundary from Float32 rounding | 0.061 mm |
| Current roads outside the selected faces | Original packed edge/finish class, original position, colour, and normal bytes |
| Radius and cost of a possible two-draw implementation | The untouched batch retains its original sort sphere; one tighter subject draw costs up to one extra draw while visible |

The intermediate quads use the actual original receiver planes. Smooth
height transitions touch only the first and last registered quads, which meet
the exact unchanged ends. The original road paints and materials remain stock.
The candidate does not reproduce surveyed construction grade; the simulation
surface itself is still an approximation. No peer texture, rock, lane marking,
new path, or road shoulder prop has been invented.

The [two-draw packet](evidence/TWO-DRAW.json) keeps the 5,358 neighbouring vertices
and normalized Int8 paint lane in their old physical ABI. Only the new compact
subject needs fractional interpolation in a Float32 lane. The current simulator
does not install either transport and uses the same original object. Native
same-frame split, neutral, coverage, colour, restoration and sorted draw order
remain required before shipping. No device frame rate or polished appearance
has been measured here.

## Reproduce

Use the locked repository dependencies and Node v24.22.3 from a checkout
containing the original road atlas (Q691 reproduces the recorded output).
The commands emit review intermediates in a fresh temporary folder only.

```sh
P=tools/art/green-bay-road-seat
W=$(mktemp -d)
mkdir -p "$W"/{stock,mesh,split}
node --experimental-transform-types "$P/geometry-input.mjs" "$PWD" "$W/stock"
node "$P/model/emit.mjs" "$W/stock" "$W/mesh"
node "$P/split/replay.mjs" "$W/stock" "$W/mesh" "$W/split"
PEI_STOCK_REPLAY="$W/stock" node --test "$P/split/seat.test.mjs"
python "$P/road-plan-audit.py" "$W/mesh/AUDIT.json"
```

[Official packed road evidence](evidence/NRN-SOURCE.json) · [Actual CPU stock emitter](evidence/STOCK-EXACT.json) · [Independent continuous overlay](evidence/STOCK-CLOSURE.json) · [Model and measured limits](evidence/MODEL.json)

The [contextual exit forecast](evidence/EXIT-FORECAST.json) is an independent
motion and homogeneous-frustum check made without native images. An earlier
unlaunched proposal used a later exit and missed the frozen clearance. The
new interval does not change the route or game physics; neither forecast
certifies in-flight rendering or option restoration.
