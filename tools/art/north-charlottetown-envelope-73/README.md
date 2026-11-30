# North Charlottetown | sage weatherboard whole-envelope study

A real 16-sided Three.js envelope, not a painted wall plane. The stock
virtual outline, original 14-triangle flat roof shape and sloped lower
boundary remain intact. Twelve earlier modeled front windows retain
their original recesses; the other façades add fourteen physically
modeled, illustrative return openings and restrained corner trim.
The wood siding, stone plinth, opaque inset glazing and worn
graphite roof surfaces are original authored materials. These are not
measurements of actual windows, siding, roof coatings or today's site.

- **Finished GLB:** the exact portable file is stored as two repository parts.
  After cloning, run `python3 studio/restore-model.py` to recover the
  original self-contained GLB in `studio/public/models/`.
- [Exact outline control GLB](studio/public/models/sage-73-control.glb)
- [Whole-envelope studio render](evidence/wing-finish.png) · [same-angle shape-only outline](evidence/wing-control.png)
- [Roof view](evidence/roof-finish.png) · [jambs and sills close-up](evidence/detail-finish.png)

The independent studio axes have no stored world transform. No release,
normal ground interaction, existing scenery integration or actual
visibility in flight has been approved. Trim can extend the overall
horizontal bounds by up to 55.33 mm beyond the preserved primary shell.
The artificial underside and studio pad are not terrain contact, grade,
a watertight production building, or a collision model. The neutral studio control is a
shape-only reference, not a recreation of the game's live shader.
The unscaled matched previews show the real model under fixed studio
cameras and lighting. The visual result still needs its natural grade,
landscape lighting and flight views, and the glass remains uniformly
dark in the current treatment.

[Original author source and replay](studio/README.md) ·
[Native detached rendering receipt](evidence/receipt.json).

[Independent virtual geometry fit](fit/README.md) checks exact all 138
source vertices in memory without storing a placement or changing the map.

The published gallery contains four selected originals from the eight native studio captures. The studio build manifest covers the sealed reproducible compiled directory, not the archive checkout; restore the split GLB before rebuilding.
