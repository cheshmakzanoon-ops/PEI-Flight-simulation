# Therese Mair House | detached corner exterior

**An original Three.js interpretation, not a measured reconstruction or a simulator installation.** This depicts the commercial and domestic sides of the historic store-and-residence at 20 Kent Street, Georgetown. All dimensions, local orientation, material colors, exact spacing and sill levels were chosen for this study. The geometry stays at its own local origin. There is no transform, scale calibration, terrain seat, satellite imagery, artwork copied from photographs, or existing building replacement.

## Evidence and artwork

- [Canadian Register of Historic Places, Therese Mair House](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=11204), entry 11204, credits the Culture and Heritage Division, PEI Department of Communities, Cultural Affairs and Labour, file **4310-20/TR10**. It documents the 1893 two-and-a-half-storey timber store-and-residence, the Kent/Richmond commercial corner, wood-shingle skin, Georgian gable and eave returns, bracketed cornices, the shop transom and larger divided sash, the dwelling bay and its hooded entry, and upper two-over-two sash. The register also says the old dwelling verandah was removed in the 1940s; this study doesn't re-add it.
- [Town of Three Rivers](https://www.threeriverspei.com/recreation-festivals-and-culture/arts-and-culture/museums/) and [Tourism PEI](https://www.tourismpei.com/attractions/mair-family-museum) corroborate the public museum at 20 Kent Street. They are not sources for the prototype's color, geometry, inside space or current condition.
- The proposed shop wraps a modeled right-angle corner with a true solid mitred bracketed cornice, four-over-four and three-over-three recessed glazing, and a distinct shop door with a transom. The domestic segment has a canted, glazed projecting bay with real base and head, and a projecting bracket-supported door canopy. Upper joinery, gable ceiling/soffit, eave returns and one brick chimney form a legible separate architectural hierarchy. Both the shop and residence roles use unlettered original geometry. No façade photos, raster textures, people, vegetation, scenery edits, historic signs or inferred rear openings are included; rear and other blind closures are intentionally plain.
- Source positions are never copied into the art. The generic roof orientation, placements and counts of the interpreted windows (apart from sash construction, where documented), plinth and original neutral palette are interpretive. The optional Three.js shader models wood courses using local coordinates and derivative filtering, not photographic pigment, normals or current observed color; the portable GLB displays static palette materials instead.

## Geographic registration versus geometry: keep separate

The public provincial address record, modern and legacy NRN named road joins and the exact signed AEB pack make **q11220/90** the unique strong locator in the current stock scenery. The 20 Kent point is 6.22094 m outside the older roof-outline polygon; next closest is **q11220/182**, the separate Georgetown Historic Inn, at 32.99245 m. Historical signed Kent road ordinal 14584 (right address 20–20) shares the exact packed node with Richmond 14575/14608. The recent government source independently matches Kent 14516 to Richmond 14507/14539 at one node.

The closer current provincial plan object **109783** overlaps 109.29 m² (80.0% of its plan, only 50.65% of the AEB outline; IoU ~0.45), and a distinct farther plan **109784** also overlaps the old outline by 70.54 m². The dated underlying OpenStreetMap summary independently associates way 824276879 with this original area, but does not justify material, direction or partial replacement. Attribution: © OpenStreetMap contributors / Geofabrik PEI dated extract, ODbL. These records are locator-only; the stock 11.93 m height field is not used in the artwork. **No placement** until independently verified support and separation from the second structure, measured relevant envelopes, exact roof/ground axes and separate authorised visual evidence. The Inn and every other scene owner remain unchanged. No full third-party polygons or unrelated addresses are distributed.

## File and verification

- mair.ts exports makeMairExterior, with 14 named material/geometry roles, individually named triangle ranges and aggregate disposable ownership. It does not attach itself to any scene. mair-exterior.glb is the renderer-free portable export: 5,190 triangles in 14 mesh parts, 59 pane patches, no external files. The exact source asset has no dependencies beyond the existing Three.js r187 package.
- mair.test.mjs verifies finite F32 geometry/winding, no duplicated whole coincident triangle, closed exact measured-in-model roof and wrap/cornice seams, all 118 triangle centres hit just inside their open recess from exterior, material-only shingle switch, and byte-exact GLB readback in Three's loader. These are implementation checks, not native visibility, field observations, dimensions or render quality.
- OWNERSHIP.json reports the legacy repeated signed join, public civic and independent modern geometry summary. owner-audit.py can rerun it using the verified local app atlas, legacy PEI NRN official zip and admitted local dated-OSM role derivative database. Its only output is bounded summary statistics; no locator sets player pose.

Offline from this folder with its existing Three.js dependencies:

    node --experimental-transform-types --disable-warning=ExperimentalWarning --test mair.test.mjs
    ./node_modules/.bin/tsc --noEmit --strict --skipLibCheck --target es2022 --module esnext --moduleResolution bundler --allowImportingTsExtensions mair.ts
    node --experimental-transform-types --disable-warning=ExperimentalWarning export-glb.mjs /tmp/fresh-mair-export.glb

No browser, GPU renderer, images, game changes or promotion were used for these results.
