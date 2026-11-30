# Recess ordinary windows while retaining the old roofs

The prototype processes original signed wall spans, not guessed mesh
volumes. The old exterior boundary has exactly its original four edges.
The window cut and its depth are real triangles. Shared Float32 edges
must match in opposite winding; this avoids T-junctions. Analytic wall and
reveal normals keep thin triangles from introducing lighting streaks.

The [physical replay](evidence/REPLAY-ORIGINAL-WALLS.json) fit 1,028 wall
faces across 179 existing envelopes. It emitted 3,100 illustrated window
openings and left all original roof geometry alone. These are uninstalled
models, not detected real façades or a claim about surveyed openings.

It would be wasteful to enable full detail across the tile: the old
patched walls use 2,056 triangles, while the full treatment uses 51,656.
The [budget replay](evidence/WALL-BUDGET.json) instead kept seven candidate
walls across three structures at the two recorded near-flight camera
rasters, using 288 additional triangles. The budget considers apparent
window size, facing and projected area. Terrain, trees or other buildings
can still hide them; this is not measured visibility, performance, or a
gameplay result. Keep the stock mesh at longer distances until there is a
verified low-cost surface finish.

Run from this folder after installing the pinned dependencies:

```sh
node --no-warnings --experimental-transform-types --test wall-mesh.test.mjs
node --no-warnings --experimental-transform-types replay-old-wall-lane.mjs fixtures/old --details > /tmp/pei-wall-projection.json
node --no-warnings --experimental-transform-types replay-wall-budget.mjs /tmp/pei-wall-projection.json fixtures
```
