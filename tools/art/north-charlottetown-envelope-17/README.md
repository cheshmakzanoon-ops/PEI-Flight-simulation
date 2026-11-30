# Charlottetown | fired-brick envelope 17

This is an inspectable Three.js architectural model, **not installed in the
simulator**. It replaces a blank virtual test shell with recessed sash,
masonry sills and heads, cut-stone accents, and distinct rear returns.
The ten original model walls, eight flat roof triangles and sloped
bottom outline are retained. The 2020 source geometry is not evidence of
the real façade's windows, glazing, cladding, entrance, or current condition.

## Actual model views

All renders are native 1200 × 760, at the same fixed studio scale. The
[plain GLB control](evidence/front-control.png) is the old virtual shape
under studio lights, not the original game's shader.

[Brick street and end](evidence/front-finish.png) ·
[Opposite side](evidence/wing-finish.png) ·
[Roof and rear plan](evidence/roof-finish.png) ·
[Eight fixed-camera native receipts](evidence/receipt.json)

The added 3D recesses and stepped rear remain visible at normal size.
The windows still read dark and repetitive, the ground-floor elevation
doesn't show a believable entry, and there is no real surrounding street
or daylight test in these images. The arts package is useful as a complete,
loadable building model, not as a photorealism or gameplay claim. The
separate planned wide flight does not prove it is visible or should be
installed at that location.

## Open the model

From the repository root, with its pinned Three.js dependencies installed:

```sh
cd tools/art/north-charlottetown-envelope-17/studio
python3 restore-model.py
../../../../node_modules/.bin/vite build
node --no-warnings --experimental-transform-types --test envelope.test.mjs
```

The restore script checks the five Git-tracked parts against the exact
4,743,064-byte GLB SHA-256, then writes
`public/models/brick-17-envelope.glb`. Open it in a glTF 2.0 viewer, or
use the pinned Vite local preview in this studio directory. No outside
textures are loaded. The original 19 primitives and nine embedded maps
are included in the GLB, not recreated from these screenshots.
The native receipt uses the original source seal; the archive only strips
trailing whitespace from the studio documentation. The executable source
and original build manifest are unchanged.

[Complete TypeScript studio source and build recipe](studio/README.md) ·
[Exact original-envelope rigidity receipt](studio/dry/BODY-RIGID.json).
