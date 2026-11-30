# Kensington | Broadway L-shaped corner block

This is a complete, inspectable Three.js model for the
[existing virtual L-shaped block](registration/). It preserves its
ten exterior wall planes, eight flat roof triangles and sloping base.
The authored exterior adds varied recessed sash, larger lower windows,
masonry and a paneled Broadway-facing entry. The permit, plans, business,
materials and current condition of any real property are not identified.
The artwork is not installed in the flight simulator.

## Views

- [Matched plain studio control](evidence/front-control.png) and
  [finished studio view](evidence/front-finish.png)
- [Street-facing side](evidence/street-finish.png),
  [roof and joined wings](evidence/roof-finish.png), and
  [actual modeled entry detail](evidence/entry-finish.png)
- [All ten real native studio receipts](evidence/receipt.json) and
  [actual original flyby crops](registration/). The flyby crops predate
  this model and use a different camera. They are not a matched in-game
  before-and-after.

The side door's revised sill stands at least 10.2 cm above the existing
virtual ground across the modeled pad. Its lower edge seats into the virtual
ground by about 19 mm, without moving the building or adding unverified
stairs. The dark base in the studio view is a display cutaway, not the
simulator's grade. See [the exact threshold and original floor
comparison](threshold-metrology/EXACT-FIT.json).

The recessed glass and irregular window sizes read at studio scale, but
the opaque panes, broad stucco and subdued roof still lack the realism of
an actual streetscape. These images are not a site, lighting or flight
qualification.

## Restore and view

After installing the repository's pinned dependencies:

```sh
cd tools/art/kensington-corner-envelope-236/studio
python3 restore-model.py
../../../../node_modules/.bin/vite build
node --no-warnings --experimental-transform-types --test specimen.test.mjs
```

The script checks the four archive parts and restores the
3,145,964-byte standalone `public/models/broadway-236-corner.glb`.
It contains 5,236 triangles, 13 material primitives and six original image
maps. It needs no outside textures. Open it with an offline glTF 2.0
viewer or use the [complete local Three.js studio recipe](studio/README.md).
