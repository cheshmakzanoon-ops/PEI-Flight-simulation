# Sage weatherboard, whole-envelope specimen 73

**Detached Three.js study, not an installed landmark.** This built specimen joins the exact prior sage specimen to the old virtual row’s actual 16-wall stepped perimeter and 14-triangle level cap, 249.0189 m² in local shape. All old wall toes and roof corners were derived from the checked archived Float32 copy. The normalized coordinate frame keeps the earlier façade’s exact width, height and contour, but neither the asset nor its recipes encode a game/site transform. The unexplored underside is just a closure across the old toes, not measured floor or grade.

The earlier central façade is exactly preserved, including twelve authored recesses at .22 m, .115 m maximum sills, its baked materials, and its independent opening layout. The new returns use shaded .176 m lap boards and slightly damp plinth joints, unequal hand-composed sash groupings, quiet bands/fascia only below the unchanged top, and a granular graphite surface on the original flat roof. Exactly fourteen distinctly labeled return openings are original illustration. None represent measured openings, material, roof construction, address, age, climate damage or current trim. No eaves above or extending a roof plan, no dormers or rooftop equipment. Local return elements are held by per-edge support gates; the far side of the former façade's plinth is naturally behind its adjoining original re-entrant wall.

Two independent GLBs in `dist/models/` need no external resources. The signed-shape control has the same untouched outline, flat old catalogue pigments and no decorative relief; **it does not pretend to run the original game shade or to be a neutral material substitute**. It is useful in seeing how much the authored roof/materials/architecture change the same object proportions.
- `sage-73-envelope.glb`: 2,386 triangles, 17 primitives and 9 embedded, mip-filtered textures. Fully opaque glTF 2.0.
- `sage-73-control.glb`: 60 triangles, including the additional invisible study underside, no textures.

The lab page is already built in `dist/`. Serve that directory using an ordinary local static server and optionally pass `?mode=finish|control&lens=front|wing|roof|detail`; the defaults are `finish` / `front`. The fixed 1200×760 page outputs exact camera matrices and actual hardware sample bits in `window.envelopeStudyReady`. The supporting toe section shown in that gallery is explicitly invented display context, not in either GLB. Neither source nor these built artifacts have been rendered by the implementer.

To rebuild with one external preregistered Three.js r187/Vite/TypeScript dependency installation linked at `node_modules`:
```sh
mkdir -p /tmp/any-fresh-envelope-output
node --experimental-transform-types --no-warnings export-envelope.mjs finish /tmp/any-fresh-envelope-output/sage-73-envelope.glb > /tmp/any-fresh-envelope-output/sage-73-envelope.json
node --experimental-transform-types --no-warnings export-envelope.mjs control /tmp/any-fresh-envelope-output/sage-73-control.glb > /tmp/any-fresh-envelope-output/sage-73-control.json
node_modules/.bin/tsc
node_modules/.bin/vite build
node --experimental-transform-types --no-warnings --test envelope.test.mjs
```
The baked normalized outline can be independently regenerated from the exact owner archives with `node extract-envelope.mjs RAW-OWNER-DIR CANONICAL-owner.generated.ts EMPTY-OUTPUT.ts`. The raw world-adjacent maps and owner transforms are not redistributed. Source ancestry and baked compiler output checksums are separate. CPU exits verify closure, continuous toe/roof station coverage, fixed source depth/terminal rays, portable texture decode, and original tuples, not on-screen aesthetic success or source survey.
