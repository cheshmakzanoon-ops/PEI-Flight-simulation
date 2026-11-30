# East Point weatherboards | detached same-camera review

[Corner](evidence/corner-comparison.png) · [Main wall](evidence/main-comparison.png) · [Return](evidence/return-comparison.png)

Each unscaled crop shows the original recessed model on the left and the
same shape with revised weatherboard material on the right. The geometry,
roof, other walls, camera, and lamps are fixed. This was a static Three.js
artwork inspection, **not a flight-simulator screenshot**.

| Camera | RGB changes ≥4 color codes | Changes outside authored facade |
| --- | ---: | ---: |
| Corner | 28,175 | 0 |
| Main wall | 54,165 | 0 |
| Return | 54,349 | 0 |

The original material, new material, exact new repeat and restored original
were captured at each camera using 1200×760 pixels and four samples. All
readbacks were opaque and both phase repeats matched exactly. Three draws
and 232 triangles were submitted in every view, including the studio floor.
These counts are not a frame-time benchmark.

The [independent review](evidence/MATERIAL-V3-NATIVE-INDEPENDENT.json) accepted
the revised finish for static use. On fully interior main wall pixels, the
99th percentile vertical difference was 8.9278 luma codes (previous prototype
16.1404; predeclared ceiling 14). The 0.235 m lap courses now read more
softly, without the prior full-width dark stripes. Trim and backed glazing
were retained. The roof and broad massing are still simplified; these are
original illustrative materials, not a record of paint, real joinery,
reflectance, or a surveyed building. No ground seating, surrounding
streets, moving view or game build was changed.

Same literal crop on both sides, x [388,759), y [183,488) for Corner;
x [367,856), y [175,473) for Main; x [396,818), y [162,491) for Return.
The only added pixels are the 12 px dividing gutter.

Before a scratch replay, [assemble the sealed binaries](../BINARY-ARCHIVE.md).
For a source-build replay in a scratch copy, put
`../original/east-193-inset.glb` at `app/public/model/east-193-v1.glb` and
`../east-193-inset-sheltered-course.glb` at `app/public/model/east-193-v3.glb`.
Link the project's locked dependencies to `app/node_modules`, typecheck and
build with Vite from `app`, and move `app/dist` to `dist` here. Verify
`SOURCE.sha256`, `BUILD.sha256`, and `EVIDENCE.sha256`. A CPU-only
`python run_studio.py` dry check (NumPy) validates the exact source and content
closure; it does not open a browser. The archived actual run was scoped
solely to the specified three static studio cuts.
