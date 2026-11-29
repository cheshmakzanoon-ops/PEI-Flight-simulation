# Dalton Hall · mapped Heritage Quad approach seated on old terrain

**Detached authored source and CPU geometry proof only; optics and game mount HOLD.**
This is a ground-level companion to (not part of) the optional Dalton roof.
The 1 m studio ground and stairs cannot be copied into normal flight. The
nominal studio path top in the signed old comparison varied from −.371 to
+.239 m relative to the coarse game model. Here no fine-studio heights or
photo pixels are used: only the four already-published ODbL footway polygons'
horizontal footprint. Their models' 1.88–2.21 m widths and warm matte paving
are illustrative, not surveyed. There are no stairs, wells, sidewalk additions
outside that footprint, collision, new trees, terrain operations, or updates
to the old roof or dispatch.

- The 31 signed old q1200031/112 corners establish the literal translation
  [4722.036062017916, 27035.379604540376]; no bearing adjustment. All 1,240
  original patch triangles are independently partitioned against 5 old N112
  facets. The final single opaque, map-free Three mesh is 1,352 triangles over
  266.009082 m²; its exact candidate–old plane height is within one micron of
  +33 mm at every typed vertex. Maximum typed XY rounding beyond a facet's
  nominal edge was 1.343 µm (not an exact-F32 equality claim). The 33 mm gather
  is only visual separation, not route footing, surveyed grade, or native
  depth evidence. No shadow casting is added; old scene lighting/shadow
  compatibility must be assessed independently before any game audition.
- Nearest source old building q1200031/112 is >3.730 m from the plan. The
  three decoded mapped hardscape complements (NRN full nominal ribbon,
  ODbL miter sidewalk, ODbL parking core and outer apron) have ≥32 m
  conservative clearance, as do original runway rectangles. All 9 possibly
  contributing old bilinear signed-cover texels across a larger closed AABB
  encode dry 255. This is source-only disjointness, not live shadow, canopy,
  transparency or co-owner draw authority.
- The model intersects receiver faces 24813/25034–25037 only and reaches
  within 3.824 m of original 16-15 | 16-16. Replaying the stock seam method
  demonstrates that all 27 legal west/east/north LOD combinations leave
  those enrolled words bit-exact **provided the original visible southern
  16-16 is regular N112**. A 56/8 south neighbor changes necessary stock
  vertices by 0.268/0.440 m and must refuse. The all-four-112 whole-tile P
  in the receipt is a representative input, not an expected full native
  P; future use must guard the literal local typed P and E, native
  owner/transform, both visible N112, and no different terrain/seam/grade.
- No cosmetic path was whitelisted through an older study. True earlier
  native 200/320 roof camera poses are **not** adequate for this ground
  role after known opaque buildings (independent center-only estimates
  33/4). Late unoccluded projection counts substantially exaggerate
  useful space, and even later center-only forecasts omit stock trees and
  other scene occlusion. There is no camera or color acceptance here.

Before any future *distinct* native audition: independently freeze two new
normal flight apertures on existing Dalton Standard Chase, same exact genuine
Begin, controller, route, 1080×700, DPR1, 4×, natural first full frame per
prospective interval, no retime/control/crop or terrain conversion. First
save the unmodified old environment and qualify visible receiver/support
intersection, canopy, aircraft, buildings/roof and mapped peers. If direct
old viewing is unreadable, HOLD, don't mount or reroute to rescue it.
Any later marked comparison must require complete source-bound candidate
role plus exact untouched old outside complete same-stage projected support,
zero RGB/alpha change in certified fully covered peers, no alpha/z spill,
true stock repeat/off/restore, and both physical contact and visual review
against floor hover or tiling. No performance, stable shadow, or pattern
readability claim from this packet.

## Offline reproduction

Node 24 and existing project Three.js r187/TS pinned. Point REPO to a local
checkout of Q660 `d0636fd62ed016bd981e284823baf2b07b2fe2aa` (or the
identical pinned source on a successor checkout). No install or network.
If needed, symlink this package's node_modules to the repo's prepared modules.
Use an empty output directory; the runner never overwrites output or repo.

```sh
sha256sum -c SOURCE.sha256
node --no-warnings --experimental-transform-types --test seat.test.mjs
node node_modules/typescript/bin/tsc --noEmit --strict --target ES2022 \
  --module NodeNext --moduleResolution NodeNext --allowImportingTsExtensions --skipLibCheck seat.ts
OUT=$(mktemp -d)
node --no-warnings --experimental-transform-types emit.mjs "$REPO" "$OUT"
for p in sealed-output/*; do cmp "$p" "$OUT/${p#sealed-output/}"; done
```

© OpenStreetMap contributors, Open Database Licence 1.0; source and adapted
polygon data are available in `data/odbl/dalton-heritage-quad`. Background
source elevation/road data are the project-pinned Natural Resources Canada
and Statistics Canada layers under the Open Government Licence – Canada;
the documented cover sources and their licenses remain unchanged.
