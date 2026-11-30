# Charlottetown | cedar house envelope 177

A complete detached Three.js house model, not just a façade. The original
virtual building supplies four eave walls, both gables, four roof-slope
triangles and the sloping perimeter at the foot of the walls. The model
adds cedar shingles, recessed sash, stone plinth and a paneled side door.
The prior five-window front is reflected left to right to fit the original
toe slope; it is not a measured as-built elevation. The modeled door
threshold sits above the virtual grade, with no invented steps or landing.

## Actual studio views

[Unworked control](evidence/front-control.png) ·
[Finished gables and eaves](evidence/front-finish.png) ·
[Roof and rear](evidence/roof-finish.png) ·
[Door, sash and materials](evidence/detail-finish.png)

These are literal 1200 × 760 studio renders, not views from the game.
There is visible depth at openings and the roof is a genuine two-plane
gable, not a texture. The close check also shows repeated shingles, opaque
glass, a raised entrance with no landing, and no proven modern eave or
drainage detail. The house is not installed, and the open survey cannot
establish its current façade or access. [Independent signed-geometry
replay](evidence/INDEPENDENT-GEOMETRY.json) ·
[All eight native camera/material receipts](evidence/receipt.json).

## Open or rebuild the model

Run from the repository root after installing the pinned project
dependencies:

```sh
cd tools/art/north-charlottetown-envelope-177/studio
python3 restore-model.py
../../../../node_modules/.bin/vite build
node --no-warnings --experimental-transform-types --test envelope.test.mjs
```

The script joins and verifies the two tracked parts, restoring the exact
1,716,548-byte standalone GLB to `public/models/cedar-177-envelope.glb`.
The 20 material primitives and nine image maps are embedded, so the
restored file can be opened offline in a glTF 2.0 viewer. See
[the complete TypeScript studio recipe](studio/README.md).
