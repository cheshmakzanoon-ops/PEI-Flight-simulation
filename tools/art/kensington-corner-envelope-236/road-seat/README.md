# Kensington | lower the existing virtual road onto the terrain

The original virtual road portion beside the
[Kensington corner](../context/) was floating 9–56 cm above the
old simulator terrain. The proposed version keeps the same horizontal
shape and linear vertex colors across the 532.92 m² crop. Recutting its
10 original triangles against the signed N112 terrain produces 54
upward triangles, consistently 3.7 cm over the same virtual ground.
This height is a model rendering clearance, not physical road grade,
crossfall, pavement thickness or a proposed real-world road repair.

| Exact paired studio view | Original virtual shape | Terrain-following shape |
| --- | --- | --- |
| Near road edge | [Original](evidence/edge-old.png) | [Lowered](evidence/edge-seated.png) |
| Road and corner block | [Original](evidence/overview-old.png) | [Lowered](evidence/overview-seated.png) |

The lower virtual surface removes the visible detached edge at these
camera angles. The road remains a plain-looking strip, and the crop ends
are not street junctions. Neither arm is the original in-game shader:
both use the same simple material, lights, ground and building.
The only changed geometry is the road surface, with normals derived
from each shape. The road does not cast shadows in these comparisons.

An independent closed-pixel check found **zero exterior RGB changes**
at all three fixed 1200 × 760 cameras, at four samples and the same
logarithmic distance setting. This establishes a local terrain-contact
technique, **not** a visually finished street, current geography, a join
into the live road network, collision, or an installed update.

[Native receipt](evidence/receipt.json) ·
[Independent geometry](evidence/INDEPENDENT-GEOMETRY.json) ·
[Independent pixel comparison](evidence/INDEPENDENT-STUDIO.json).

## Reproduce

Restore `broadway-236-corner.glb` in [the studio](../studio/README.md),
then copy the exact file into this directory's `public/models/`.
With pinned repository dependencies, build with
`../../../../node_modules/.bin/vite build`.
The loopback viewer accepts `?mode=old|seated&lens=street|edge|overview`.
`python3 seat-local-road.py DETACHED-CONTEXT.json` reproduces the
mathematical road patch using NumPy.
