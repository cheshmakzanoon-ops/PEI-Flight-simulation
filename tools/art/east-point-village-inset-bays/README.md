# East Point village: inset virtual wall depth

Two portable detached Three.js r187 studies: `east-193-neutral.glb` is the original whole 14-triangle envelope under an explicitly **studio** material; `east-193-inset.glb` replaces four wall triangles with an original two-wall study. The 220 new triangles are one opaque batch. Ten original triangles keep both untouched sides, the gable closures and the two pitched roof planes, with no exterior roof, eave, footprint, toe, grade, or grade-contact alteration. Both archives are 100% local relative geometry. Nothing installs or changes the game.

Three deliberately non-repeated, space-consuming bays use actual bevel, sill, head, end and opaque backing surfaces with 0.76/0.34/0.56 m real depth. The main 4.6 m opening reads as a sheltered, backed wall bay rather than competing tiny windows. The side return is quieter. The main broad head/sill and muted glazing set the hierarchy; the neutral sage/stone/blue-gray tones, frames, paired glass and solid lower infill are original illustration, not current materials. No fronts, real doors, steps, cladding identity or true openings are claimed. No 3D detail leaves the signed footprint beyond tested Float32 representational tolerance (<2 micrometres); no roof overhang, street object, neighbour or landscaping was made. Signed seam endpoints and outer edges are whole, not a guard band. The opaque rooms terminate geometrically. No textures or source image pixels are copied.

## Evidence boundary

- Current read-only base `f698fa5d3a8d9f2795911196c61dc6cb734ec166`; signed building wire `q1333` `bcc9434d…` and exact output of the original generator. Six emitted old attribute streams, including actual U8 facadeStyle and the negative-zero normal words, are verified in `ORIGINAL.json`. The first two side spans are `[10770,10776)`, `[10776,10782)`; all ten preserved wall/gable/roof triangles live at `[10782,10812)`. Protected row /49, failed roof /48, and nearby /136 and /27 are not in any author lane.
- Road relation uses existing signed packed NRN row 14067, chord 7. The two faces are a near-side wall and a road-away return; no claim that their current real facades face the road or carry this design. Nor does the older near screenshot establish a house type or current use.
- The published close village crop at the earlier flight view supports the visually obvious big shell; it does not allocate attributable pure pixels to specific walls. `APERTURE.json` replay of separate exact actual P/V at 259.59/296.38 m (1080×640, Q original standard roof fixture live, no new flight) intersects Float64/F32 five-ray CPU squares. Only original same-tile opaque occlusion is included. The two old wall planes have 414/495 and 616/907 full CPU sample squares; pure reveal-family simulated capacity is 30/9 and 62/21. The main mouth spans about 10×14 px /11×20 px with 2.91/4.08 px of internal reference displacement. These are physical forecasts, **not** shader/resolved colour, terrain, forest, actual HUD/aircraft, native ownership, or an in-game result. In particular, the weaker return could get too small; depth readability requires a genuine fixed-size scene review. Do not accumulate multiple masks or crop out protected scenery.
- Original East Point stock provenance (`tools/art/east-point-measured-roofs/rim/stock-owner.mjs`) and the current standard roof receipt are independently pinned in `PRELOCK.json`. Q /49 must remain actually live, and Q /48 and all other held or fitted geometry must stay stock. `RANK.json` distinguishes other streetscape prospects not enrolled here.
- Next value step only after separate scoped approval: an original-only HUD/terrain/canopy/aircraft/owner opposition witness for these two old walls, from real standard neutral Chase, with no new raw query interfering with the measured roof. No positive/studio transport or candidate mount on that diagnostic. If those exact role regions aren't clearly available at two genuine untouched frames, hold rather than move trees or retime. This package is safe as detached origin artwork even then.

Virtual stock geometry derives from Natural Resources Canada Automatically Extracted Buildings under the Open Government Licence – Canada. The existing authenticated packed road source derives from Canada's National Road Network under the same licence. No location, textures, photos, or owner registration are embedded in the GLBs. Three.js r187 is used only for the detached physical art, package and tests.

## Reproduction

With exact source checkout path as `C` and Node 24/TypeScript/Three r187 available through its existing node_modules:

```sh
sha256sum -c SOURCE.sha256
sha256sum -c OUTPUT.sha256
node --disable-warning=ExperimentalWarning collect-envelope.mjs "$C" | cmp - ORIGINAL.json
node --disable-warning=ExperimentalWarning --test geometry.test.mjs
./node_modules/.bin/tsc --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --noEmit --skipLibCheck east-bays.ts
node --disable-warning=ExperimentalWarning export-study.mjs --verify
node --disable-warning=ExperimentalWarning forecast-input.mjs "$C" | python3 forecast.py | cmp - APERTURE.json
```

The tests check exact old schema/receipt rejection, immutable input, retained vertices and words, two watertight wall disks with correct oriented edge incidence, exact perimeter corners, finite interior/plan limits, and ray intersections at original rim and backed recesses. The GLB readback uses the actual Three.js `GLTFLoader`; no browser or screenshot was run.
