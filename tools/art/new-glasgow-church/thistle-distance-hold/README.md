# New Glasgow thistle: lighter 3D silhouette, detached only

The original detailed thistle and church are not edited. This separate distance-budget proposal keeps all original cardinal extents and the exact original 15,552-vertex subject prefix: church body, all eight spire-cap faces, plus the entire original forged socket and shaft. Original detached placement is identity, with 0.02499962 illustrative metres of socket embed and approximately 0.00428491 m² of overlap across the original cap plane. It does not assert a real building datum, present finial or surveyed identity. No photography, painted contours, billboard or extra visible role. Distant new members use the original iron material's existing low-detail branch, not textures or lighting tricks.

Four simplified open curved volutes, two stepped curved tapered leaves and one stepped cup–waist–bud are made from exact original F32 points. They have real thickness and complete caps. All eight connections are supported by a nonzero interior ball against the old assembly (minimum certified radius ≈1.251 mm in illustrative local units). V2 has no same-part overlaps in an independent exact-dyadic check, including coplanar and adjacent cases. It used matched blade diagonals and two small permitted changes of ring ordinals for each unsafe right curl. All geometry criteria, including original apex (the original cap centre maps to the same old Y) and actual scope, rechecked.

| Detached study | Ornament triangles | Total church triangles | Four typed shader lanes | Church draws |
| --- | ---: | ---: | ---: | ---: |
| Existing close model | 12,080 | 17,104 | 1,847,232 B | 1 |
| Fixed far proposal | 716 | 5,740 | 619,920 B | 1 |

This removes **94.1%** of the ornament's triangles, not 94.1% of all artwork. These are emitted geometry and one-material draw-candidate counts, not timings or evidence of installed scenery. There is no flight selector or active map mount. The supplied OBJ is geometry-only local review material (not a second deployed method or a replacement for the proven upper detailed model).

## Coverage result
At the scale-only detached 984×600 reference (roughly 80×77 church pixels and 6.15px geometrically projected finial), original old-versus-close changed 14 pixels. That prior count is not a full silhouette mask. At the same unshifted projection the V2 geometry with a **nominal** 4× pattern gives .600 weighted IoU and .778 relative area. Across four registered far directions and four shifts, 32×32 subpixel numerical area is .712 (minimum .80) and nominal relative area is .718 with additional weak phases. The independent fixed native 4× pair likewise returned weighted IoU .611/.545 and coverage .8125/.54545, below the old-outline requirement. No spill outside the registered ornament projection. **HOLD as a flight tier:** the solid shape is useful as a detached prototype but loses too much projected coverage. Do not make narrow iron wider to force an approval, and do not infer native phase-sweep or flying Game Standard proof.

V1 independent archive 2bd2b88cbbb36802f1912365ff07141118bf3d32e298b3887d7926089ebe38ac documents a different rejected shape (proper own-part self-crossings). It was never rendered. Don't reuse it. V2 also stays detached.

## Offline reproduction
Use plain link aliases church-source to the original tools/art/new-glasgow-church project directory and node_modules to the corresponding locked Node24 / Three r187 dependencies. All old source anchors are in ORIGINAL-SOURCE.sha256. Nothing reads the browser, online resources or world data.

    sha256sum -c ORIGINAL-SOURCE.sha256
    sha256sum -c V2-INPUTS.sha256
    sha256sum -c V2-STATIC.sha256
    node node_modules/typescript/bin/tsc -p tsconfig.json
    node --disable-warning=ExperimentalWarning derive-lod.mjs | cmp - src/flight-silhouette.generated.json
    node --disable-warning=ExperimentalWarning verify-assembly.mjs | cmp - GEOMETRY.json
    node --disable-warning=ExperimentalWarning project-silhouette.mjs | cmp - CPU-SILHOUETTE.json
    node --disable-warning=ExperimentalWarning export-finial.mjs | cmp - local-thistle-silhouette.obj

makeChurchFlightSilhouette() in src/flight-silhouette.ts builds the separate review model from ordinary church parts plus the compact donor packet, without generating the high ornament at runtime. It shares the exact accepted original vertex/fragment sources and originals' shader uniform value. The optional CPU verification builds both complete shapes to compare; nothing invokes the new factory in the existing church viewer or game.
