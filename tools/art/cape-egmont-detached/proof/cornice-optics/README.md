# Matched static optics: Cape Egmont cornice

Two original assets at the same position, camera, depth, light and
tone mapping. These 1:1 crops omit the glass region. They are not a
simulator view, an in-flight performance test, or a survey.

| Original straight bevels | Rounded opaque timber cove |
| --- | --- |
| ![Original bevels, at exact material scale](joinery-old.png) | ![Rounded cove, at the same material scale](joinery-coat.png) |

The actual Three r187 opaque-only source was checked on Mesa llvmpipe at
900×750 with four samples and 24-bit depth. Software-rendered deltas above
two RGB codes: 5,663 exterior, 21,762 deck and 37,032 close joinery. Every
change stays inside the exact old/new projected triangles and the opposed
visible trim mask. Stock full/split/restore and candidate repeat are
byte-identical respectively; alpha is untouched. Shadows, transmission
and PMREM were not included. These checks qualify the detached art only.

[Raw comparison digests](matched-mesa.json) · [Independent geometric
miter, source and peer replay](independent-miter.json) · [Airside siting
and terrain limits](terrain-eave-risk.json) · [Fixed optical scope](STATIC-PRELOCK.md)

Run from the repository root with its Node 24/Three r187 dependencies,
Python with NumPy, Pillow and PyOpenGL, and Mesa EGL:

```sh
P=tools/art/cape-egmont-detached/proof/cornice-optics
W=$(mktemp -d)
node --experimental-strip-types "$P/export.mjs" . "$W/input"
python "$P/render.py" "$W/input" "$W/screens"
node --experimental-transform-types "$P/terrain-eave-risk.mjs" . > "$W/terrain.json"
```
