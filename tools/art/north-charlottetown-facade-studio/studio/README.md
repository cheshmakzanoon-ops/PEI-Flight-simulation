# Detached North Charlottetown: aged material façades

Three independent original materials on existing relative outlines, **not a
street survey, player mount or claim about any real building's paint,
glazing, height or age**.

| Old relative panel | New finish interpretation | Portable file | Triangles |
| --- | --- | --- | ---: |
| /17 | Firing-varied red/buff stretcher brick, softened mortar, cut-stone heads and minor tier detailing | `dist/models/face-17.glb` | 2,238 |
| /73 | Muted grey-sage weatherboard, softened level contrast and older pale casings | `dist/models/face-73.glb` | 892 |
| /177 | Slate-painted cedar-like shingles, restrained plinth and corner trim | `dist/models/face-177.glb` | 412 |

The factory imports the exact earlier bare geometry. All old position and
normal words, ordered physical aperture positions, the prior relative
x/y boundary, 0.22 m physical recess and 0.115 m existing projecting sills
are retained. New thin chamfered trim skins follow the existing wall,
sit on the original face or inside its old casing bands, and never
fill the centres or widen the source extents. No added windows, shutters,
door, guessed roof/walls/holdout or camera placement. Original finish
detail is a small standalone art study, not an in-game lighting solution.

The weatherboards, stretcher-bond brick and shingles are authored in
local metres; minor relief/roughness are evaluated before lossless PNG
packing. Colour/normal/AO-and-roughness maps are embedded in standard
textured glTF, with bilinear mipmapped filtering and no shader extension,
external image, photo/pixel reuse, downloads or plugin. Textured cladding
and parts of the existing old base share the same coherent metre map;
window tint is opaque illustration, not measured reflection or interiors.
Everything outside this detached specimen stays unchanged.

## No-render verification

Use Node 24 and the original project Three r187/TypeScript/Vite:
```sh
./node_modules/.bin/tsc -p tsconfig.json
node --no-warnings --experimental-transform-types --test finished.test.mjs
R=$(mktemp -d)
for id in 17 73 177; do
 node --no-warnings --experimental-transform-types export-finish.mjs "$id" "$R/face-$id.glb" > "$R/face-$id.json"
 cmp "$R/face-$id.glb" "dist/models/face-$id.glb"
 cmp "$R/face-$id.json" "dist/models/face-$id.json"
done
./node_modules/.bin/vite build --configLoader runner
```

`finished.test.mjs` verifies exact inherited old typed geometry,
unchanged physical openings and x/y/z limits, independently checks new
bevel support and pairwise separation, and loads all three complete
standard GLBs through the actual Three.js GLTFLoader with a CPU PNG
decode shim (no renderer). If serving for a separately reviewed studio
test, use only this detached `dist/`; the selector `?row=17`, `?row=73` and
`?row=177` preserves the earlier standalone light/camera/shadow field,
and each state exposes `window.depthStudyReady`. Until actual 1× review,
all claims are procedural source/asset metrology, not viewed improvement
or ordinary flight evidence. The original bare files and visuals were not
edited or included. No test launches graphics.
