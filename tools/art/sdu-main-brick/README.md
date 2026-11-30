# SDU Main Building: detached red face-brick backing

**Detached source study only.** The official UPEI campus map identifies
the 2020 source row as SDU Main Building #5. The Canadian Register (entry
5897) and UPEI building description document red face brick with stone
trim. The muted `#aa685b` reference is original illustrative material,
not a current color survey. No image pixels, actual window placement,
stone band, door, roof/annex, tree or terrain changes. The separate
roof source hold is not reopened.

`q1200031/100`, whole building 24,762-vertex original tile: only outward
historic arm edges **10 and 11** on the observed southwest approach
(three-vertex ranges [8664,8667), [8667,8670), [8670,8673),
[8673,8676)). All other old row walls, the other long return, lower
wing, roof, nearby buildings, shadow, geometry, foliage, and ground are
excluded. Identified from exact stock stream positions and the real
unmarked 337.557/386.313m stock matrices; no optical extent proven yet.
No guessed opening or invented glazed edge. Both authentic foreground
forms/heritage style are preserved by leaving the original geometry alone.

## Borrow API (no native connection here)

`SDU_BRICK` pins original atlas/wire bytes, ordinal, cardinality, old
non-indexed draw, source shader hashes, six typed lanes and model.
`spliceBrickSource(oldV,oldF)` exposes a pure source splice for inspect;
`buildBrickPacket(actualMesh,scope)` verifies exact arguments and
hands back `{old,geometry,variant,source,still,arm,close}` or refuses.
The scope requires {atlas,tile,ordinal,rowCount,packed} from the same
already authenticated original request; this library does not fetch or
mount. No new texture, geometry, index, attachment or pass. All old
uniform wrappers are borrowed verbatim, and original material/scene not
assigned or modified. No texture clone. Candidate render injection must
stay in the original correctly sorted renderBufferDirect call with
already enrolled original geometry; the live host owns scene/registry
ownership, GL ABI/program/VAO/exact scalar uniform checks, per-arm
actual draw count, lifecycle and whole-render rollback. The optional
hold packet only checks pointers, versions, and common immutable material
fields after one exact hash; it is not a live proof of unversioned bytes.

The patch adds a flat per-triangle eligibility in vertex shader. The same
fragment predicate returns true only for this original non-indexed role
and exact zero area response from all four unchanged filtered stock
glass/reveal/sill/mullion criteria. Retain existing floor and periodic
course attenuation, daylight, aerial grade, alpha, depth, original pane
and existing procedural trim formula. Outside substrate no changed
RGB branch. Linear diffuse approximate luminance is matched, with bounded
palette correction and 0.68 blend; no fabricated mortar/dirt grid. Native
resolved mixed pixels can contain both old pane and backing samples
and are not proof that glass or stone changed. Unknown trim materials are
not claimed surveyed; original analytic masks are the only preserved
simulated trim roles. No color source claim beyond documentary masonry.

Arms: `neutral` (gain=0/marker=0), `brick` (gain=1/marker=0),
`substrateA` and `substrateB` (gain=0, marker 1/2). Paired literal
magenta/green designated only on the exact same eligible sample after
the original colorspace transform, keeping alpha unchanged. Native
linking of the Three r187 stock variant is not tested here. A future
one-shot must use real full old then neutral / art / repeat / marks /
restore on the very same genuine pose, clip to exact old source, and
keep original opaque neighbors and all other material/alpha unchanged.
Old/compiled-neutral/restore equality and real artist review should bar
unfounded promotion. Do not retime to add coverage.

## CPU reproduction

Node 24 and exact locally prepared project Three r187. Set `PEI_REPO`
to checkout with the exact original baked q stream and stock shader.
```sh
sha256sum -c SOURCE.sha256
PEI_REPO=/path/to/PEI node --no-warnings --experimental-transform-types --test test.mjs
node node_modules/typescript/bin/tsc --noEmit --strict --target ES2022 \
  --module NodeNext --moduleResolution NodeNext --allowImportingTsExtensions --skipLibCheck sdu-brick.ts
```

Sources: [Canadian Register](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=5897),
[UPEI Main Building](https://www.upei.ca/about-upei/visit-the-campus/main-building).
NRCan Automatically Extracted Buildings (2020), Open Government Licence –
Canada. Described palette and detached shader are original, not licensed
photo textures.
