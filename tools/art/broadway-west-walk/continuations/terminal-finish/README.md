# Broadway terminal contact: detached concrete material

This source-only packet binds an original muted concrete finish to the exact
Q733 **terminal-contact** proposal, not to the earlier 396-vertex path. There
are three separate unindexed meshes (462, 612, 426 vertices); their existing
six tapered tips, source measures, cap/skirt seats, affected area and all
gaps remain. No receiver, road, vegetation, aircraft, bridge, crosswalk,
surveyed width, ramp or collision behavior is added or changed.

## Exact contract

- Geometry factory: Q733 db4fcc9a2a558e0bda7a207ff74995f9af17b352
  `tools/art/broadway-west-walk/continuations/terminal-contact/terminal-contact.ts`.
  The exact typed original CPU tuples and per-vertex original receiver Y were
  emitted independently from the saved public-base inputs. All five issued
  lanes and the local origin are pinned, not variant-by-epsilon. If authentic
  future browser emit changes words, this profile **holds**; add no permissive
  range or guessed offset.
- The unchanged lanes are `position`, `normal`, `uv`, `color`, `contactRole`.
  `uv.x` is signed metres across the path, `uv.y` is original chainage in
  metres, and role 0/1 is cap/skirt. This never substitutes normalized width
  for physical distance. Shape starts, ends, taper lengths and authored
  width scales are exact source values.
- `certifyTerminalFinish({group,meshes})` only accepts the known complete
  **detached** Three r187 CPU issuance, read-only. If valid, `material(run,0|1)`
  returns an independent MeshStandardMaterial plus its immutable uniform
  ABI. At most one allocation per run/arm; external disposal retires it.
  The lease pins original author geometry pointers, positions and culling
  envelopes, old PBR/raster state, attribute shape/epoch and exact bytes
  (strict `still()`). `comparisonStill()` allows only issued alternate
  material objects on their exact family members for a separately audited
  physical host. Neither helper installs, replaces, modifies or restores
  an object or owner. The caller must restore any loan it makes itself and
  validate the actual current scene and GL state. Disposing the lease
  never disposes or rewrites the original geometry/material.
- Later WebGL uniform ABI: `bwyTerminalFinishGain` float literal 0/1,
  `bwyTerminalProfileM` vec4 Float32 [first station,last station,lead,tail]
  and `bwyTerminalTipScale` vec2 Float32 [head,tail]. Varyings carry the
  original metres, modeled exposed height and exact flat role. Gain 0
  keeps the Q733 recut geometry and its **original** vertex-colored paint
  and PBR normals. It is not the 396-vertex Cast arm or bare-world arm. No
  material textures or extra draw calls are introduced by this bridge,
  and no performance or GPU link is claimed.

## What the finish does

A single in-place RGB-only matte pigment for both cap and skirt. The concrete
is slightly warmer and darker than the previous cast swatch, with broad
restrained variation and smaller filtered aggregate. Soft irregular
1.73 m slab-joint weathering fades before the real edge and at each taper.
It is deliberately original pavement styling, not documented slab positions.
The terminal tint is restrained and opaque, applied without coverage or
visual alteration to the floor. There is no separate black marginal band,
alpha, texture, displacement, color on the receiver or terminal brightness
boost. Opaque stock-paint configuration remains FrontSide, depth-tested,
depthWrite disabled, no alpha-to-coverage, no shadow mode edits.

The shader takes derivatives before gain/role-dependent conditions. For
the original vertically oriented skirt only, the local Jacobian of
(cross + station, Y) estimates apparent **above-ground** exposed height.
The actual modeled lifted cap is .018 m at the tips and .082 m in the
unmodified middle. It reconstructs the original ten sampled intervals in
the vertex shader, then interpolates that lifted amount down the submitted
side. The below-ground foot is not part of the numerator. The correction is
bounded and only softens the PBR lighting normal on subpixel skirts toward
the world vertical; it fades to zero at 1.26 projected pixels, leaves all
caps alone and is not a change to native geometry/coverage or a claim that
all physically shaded sides become bright.

`dry/CONTACT-BOUNDS.json`: maximum CPU Float32 model-to-original floor
3.2453 µm, four witnesses per cap triangle below 3.205 µm, all 166 unique
skirt-top P/UV tuples matched to the cap. A direct Jacobian control at
identical derivatives yields 0.25 px for the .018 m tip and ~1.139 px for the
.082 m body. This is a local calculation, not a measured native pixel
height or a projection/outside scope allowance.

## Reproduce

Three r187, Node 24, TypeScript, and optional installed libshaderc:

```sh
./node_modules/.bin/tsc --noEmit
PROOF=1 node --no-warnings --experimental-transform-types --test terminal-finishing.test.mjs
python3 parse-glsl.py
mkdir -p /tmp/BROADWAY-REPLAY
node direct-old-factory.mjs REPO ORIGINAL-CONTINUATION-FOLDER /tmp/BROADWAY-REPLAY
```

Use the exact signed source scope and extracted-file outputs from Q733's
original registered CPU recipe. The optional last command independently
calls the actual factory, exercises six r187 CPU material hooks, compares
the original response and output bytes, and leaves the study unmounted.
The offline parser checks neutral and alternate expanded FrontSide templates
from the same prior r187 source, with symmetric non-live ES310 compatibility
substitution and a reserved-keyword negative. No native link is implied.

See [NEXT-COMPARISON.md](NEXT-COMPARISON.md) for the prospective separation of
material and geometry controls. This package is not a browser host, token,
game mount, or scored rendered artwork.
