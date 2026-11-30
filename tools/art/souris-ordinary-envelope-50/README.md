# Souris | Low-rise streetscape envelope

This complete original Three.js model replaces a plain block **in a detached
art studio**, not in the simulator. It keeps the six original virtual wall
planes and low flat cap and adds asymmetric recessed windows, fascia, base
trim, a louvre and a panelled entrance. The physical openings and materials
are authored details, not a survey of a real property.

- [Plain control](evidence/street-control.png) and
  [finished building](evidence/street-finish.png), from the same studio camera
- [Entrance control](evidence/entry-control.png) and
  [finished entrance](evidence/entry-finish.png)
- [Roof](evidence/roof-finish.png) and [glazing detail](evidence/detail-finish.png)
- [Native render receipt](evidence/receipt.json) and
  [independent specimen checks](registration/)

The threshold was checked against a CPU reconstruction of the original
virtual terrain. The neutral studio floor in these images is not that terrain.
The panes and roof weathering remain stylized. There is no live-play comparison,
current property identification or in-game placement in this package.

## Restore and view

From the repository root with the pinned dependencies installed:

```sh
cd tools/art/souris-ordinary-envelope-50/studio
python3 restore-model.py
../../../../node_modules/.bin/vite build
node --no-warnings --experimental-transform-types --test specimen.test.mjs
```

The script restores the exact 2,169,504-byte portable GLB to
`public/models/souris-50-envelope.glb`. It has 1,576 triangles and embeds the
original material textures. Open it in a glTF 2.0 viewer or serve the bundled
studio locally. The [sealed source notes](studio/README.md) predate the native
renders; the complete old simulator fixture buffers named in their manifest
are only partially bundled: the six authenticated buffers needed by the tests
are included, along with the render receipts and owner/grade proofs.
