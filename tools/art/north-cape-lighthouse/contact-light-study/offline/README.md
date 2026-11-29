# North Cape · simulated contact light

**Detached candidate. No new native images, no default, no live merge.**
The original white tower reads slightly apart from the ground in the accepted
Standard shots. Make the darkening belong to the tower silhouette and existing
sun, not a new dark decal. This prototype only interrupts the stock direct
light over one original ground triangle; it does not invent a larger concrete
toe, lower the terrain, relight the panes, or copy a reference photo.

## Result, without a renderer

The fixed simulation's central ray matches all 135,900 decoded pixels of the
earlier point-source SDF. The new 13-direction angular disc integration is
138.7416 m² equivalent full shadow, vs 138.7556 m² for the earlier point
source. Penumbra/partial pixels grow from 1,129 to 3,330 texels without a
broader footprint permission. All sampled projected polygon vertices remain
at least 0.55395 m within the signed N112 ground facet and 0.39349 m inside
the same field rectangle. The rectangle has a separately logged 0.16046 m
minimum signed receiver edge reserve. These are simulated support checks,
not a ground survey or real current sunlight.

The design is noticeably less assertive than the old exploratory 35% full
albedo multiplier. It blocks only the existing directional 0.31 × light
term: full occlusion reduces the original modeled ambient+sun linear
scale by about 20.21% on this facet. The original aerial and its detail
streaming, existing terrain appearance, 0.90 ambient floor, coast rejection,
air/mist, tone mapping and alpha remain the original inputs or expressions.
No radial halo, hard edge paint or contrast enhancement. On the unchanged
archived physical camera matrices, the CPU upper/opportunity count is
258 and 1,485 potentially shaded **pixel centres before occluders**;
the exit has zero. Their old plane derivative footprint is about
1.60–1.88 m and 0.50–0.66 m respectively. Nothing is claimed yet about
new visible RGB, temporal filtering or artifact-free canopy/prop competition.

Memory is one 450×302 R8 field, 135,900 uncompressed bytes (3,785-byte gz
wire fixture), not new geometry or an extra scene draw. Four L0 linear
taps are only taken within the supported local rectangle. This is not a
hardware performance claim. Finite directional quadrature and fixed
screen-space filtering are illustrative; not a photometric measurement.

## Read-only study integration

- Supply the original active source on the verified Q647 Standard North Cape
  route, the genuine regular tile 5-0 owner from World, and the authenticated
  near opaque part already present in the scene. The point-source SDF is a
  geometry regression asset, not a second live texture. SHA the raw derived
  field and original high caster, and keep the three local F32 P/N/UV rows
  and exact E words and actual matrix in custody.
- `stageNorthCapeContact` returns an unmounted ticket. It verifies the
  pinned atlas hashes, registered local mesh, complete dry field, literal
  caster, format and shader replacement. It does not call GL. The host
  `qualified()` must bind the real route/epoch and old render/view permission,
  not hard-code true. Stage failure is a stock paint.
- `linkNorthCapeContact` is for a future approved native harness. It must
  link the exact borrowed material against the current scene. No shader
  editing or cold probing of the product's original material, no auxiliary
  paint. There is no host URL, mounting option, or product hook here.
- Install `northCapeContactDraw(renderer, native).direct` **once in the
  detached harness, before V2 records its original direct reference**. V2
  can still use its local normal wrapper. Do not temporarily move that
  captured reference. `paint(ticket, linked, arm, ordinaryScenePaint)` then
  arms only one existing ground material at the actual sorted submission
  slot. Candidate and old mesh retain the same material for the sort and
  scene traversal; no stock uniform/texture versions or placement mutate.
  `variant-off`, `shade`, `role-a`, `role-b` bracket one ordinary native
  paint each if later approved. A refused draw delegates its original
  arguments. Repeated/incorrect calls are a failed receipt, not a claim
  to undo a canvas already painted. Both scope and mode clear even on
  an exception. Dispose only the substitute material and private field.
- Real native acceptance remains the preregistered moving comparison,
  including shader linkage, actual one ground draw, actual source and base/
  detail incumbent texture identity, same old body/glazing programs,
  exact alpha/peer/exterior/restore and no false shade when the building/
  terrain owner is absent. Read output at original 1:1 before deciding
  whether the darker ground belongs to the scene. Do not treat a signed
  projected pixel or altered sampled brown as a visible ground witness.

## Offline replay

Set `PEI_SEALED_CHECKOUT` to the existing sealed Q647 North Cape Standard
successor checkout with Three 0.187.0 dependencies. If needed link its
`node_modules` into this detached study. No browser/job is started here.

```sh
node --experimental-strip-types tools/emit-caster.mjs "$PEI_SEALED_CHECKOUT" /tmp/north-cape-caster.f32
OPENBLAS_NUM_THREADS=1 python3 -B tools/project-disc.py /tmp/north-cape-caster.f32
./node_modules/.bin/tsc -p tsconfig.json
node --no-warnings --experimental-strip-types --test test/contact-light.test.mjs
```

`tools/project-capacity.py ARCHIVED_V2_NATIVE_DIR` requires only the exact
old `phases.json` receipt, not photographs or authored candidate raw frames.
Its CPU footprint is deliberately distinct from a future renderer result.
In a release/archive copy retain only the artifact allowlist; raw F32, raw
decoded texels and logs can be regenerated. No V2 or main files were edited.
