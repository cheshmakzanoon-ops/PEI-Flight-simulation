# Charlottetown City Hall: road and sidewalk clearance gate

This is a repeatable **hold**, not a City Hall replacement or a survey of
today’s pavement. A tower roof can overhang a walk; its high returns cannot
define the ground wall line. The retained input is a 16-cell aggregation of
57 first returns. It contains no raw pulses, provider imagery or interpreted
tower foundation. See the [city hall source notes](../../../docs/qa/charlottetown-city-hall-registration.md)
for the original two Natural Resources Canada objects and acquisition limits.

From the repository root, with Node project dependencies and Python
**PyProj** and **Shapely**:

~~~sh
D=$(mktemp -d)
node --experimental-transform-types tools/qa/city-hall-clearance/emit-stock.mjs "$PWD" "$D/scene.json"
python tools/qa/city-hall-clearance/clearance.py "$D/scene.json" tools/qa/city-hall-clearance/roof-cells.json "$D/result.json"
~~~

The emitter runs the actual original Three.js road and sidewalk-cap
constructors with the pinned world terrain, cover raster and regular land
mask. It compares projected triangle footprints in the same scene metres.
The output gate checks all four data hashes, 57 road triangles, 195 mapped
sidewalk-cap triangles, and the unchanged compact support input. It does
not open the raw sources, change the game, test clipping in a live browser,
or imply the mapped sidewalk accurately represents the current physical curb.

The compact support remains **8.49 m** from the nearest emitted pavement,
but projects onto **0.714 m²** of mapped sidewalk caps. A **0.50 m**
horizontal control expansion raises that overlap to **3.342 m²**.
This invalidates using the roof support or an expanded envelope as a wall
or plinth footprint; it does not invalidate a separately measured overhang.
Future exterior art must prove wall-bearing lines and walking clearance on
the actual Standard scene before the protected sidewalk is changed.
