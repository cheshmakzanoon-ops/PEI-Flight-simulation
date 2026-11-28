# Wood Islands Harbour departure

Choose **Wood Islands · harbour pass** in Dispatch or in the in-flight atlas.
You can also add `?departure=wood-islands-harbour` to a local game's URL.
The virtual air start is 63 m above the simulated strait, heading northwest.
It leaves the existing default departure and all earlier positions in the
catalogue unchanged.

**Base scenery only.** The pass makes the area directly flyable. It does
not replace the low-resolution shoreline, the generic lighthouse
building, the harbour structures, or the road grade. The artwork for the
[keeper's lighthouse](../../tools/art/wood-islands-exterior/) and
[MV Confederation](../../tools/art/mv-confederation-exterior/) is separate.
Neither asset is mounted on the route. This is not an approach procedure
or a real-world navigation tool.

## Flight checks

The standard flight model begins above stock water and reaches the mapped
headland on its left. The unchanged neutral controls keep the simulated
flight clear of existing ground over a 16-second check. The real device
test used 1200 × 760 pixels and four-sample antialiasing with the ordinary
Chase view.

A separate temporary instrumented build identified the exact original
building draw; the official packed atlas served the q1010 bytes as a
206 response. The same original 66-vertex interval visibly contributed
3,266 and 6,032 pixels at 278.989 and 329.073 m into the course. At 643.222 m
it was behind the camera, and all five frames are byte-identical to stock,
with unchanged alpha and no other source modified. This verifies ordinary
sightseeing through the harbour area, not exterior fidelity.

[Native stock receipt](wood-islands-native-stock-receipt.json) ·
[Local terrain limitations](../../tools/geodata/wood-islands-terrain/)

## Optional one-cell shoreline seam treatment

For the explicit Wood Islands preview, add
`?departure=wood-islands-harbour&woodIslandsShoreJoin=1` to the local
simulator URL and begin the normal flight. The option is separate from
the base harbour pass. The rest of the world does not load the optional
render module when the option is off.

It only applies in the documented Standard Chase configuration with a
1200 × 760 drawing buffer at device pixel ratio 1, native four-sample
WebGL2 and the original local terrain, water and atmosphere draw.
It silently leaves the original scene intact when those conditions or
the signed source do not match. It is not a new coastline or a terrain,
flight-contact or physics change. The rest of the bank remains stock.

See [paired original and active captures](wood-islands-coast/standard-option/)
for the same-frame native scope and the two out-of-view checks.
