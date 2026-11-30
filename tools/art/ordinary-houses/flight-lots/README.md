# Kensington | First ordinary-house flyby

Three wall faces on two existing simulator buildings were compared during
one real virtual flight. The old roofs, footprints and surrounding stock
scene were kept. The batch used 182 authored triangles in one additional
draw, replacing six original wall triangles. Real window openings have
backed recesses rather than being stamped on the wall.

Both matched views restored the original frame exactly. The independent
projection check found no changes outside the three scoped walls and no
alpha changes. This shows that the approach can fit neighboring buildings
without repainting the scene. It does not authorize general rendering,
confirm real façades or diagnose hardware performance.

**Visual hold.** The recessed windows are real, but the walls read too
blank and flat at flight distance. Window groups, visible trim and cladding
need a stronger composition. This version is deliberately not in the
local playtest or the public build.

- [First matched comparison, native-size crop](evidence/d235-matched-detail.png)
- [Native inputs and readback hashes](evidence/NATIVE.json) /
  [independent scope check](evidence/ORDINARY-LOTS-NATIVE-INDEPENDENT.json)
- [Source](source/) /
  [laboratory scene patch above the Kensington V2 source](replay/lots-scene.patch)
