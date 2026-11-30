# Matched stock and measured top surfaces

![Equal-scale Three.js views of five stock roof faces and the sparse LiDAR reconstruction](roof-relief.webp)

A real standalone Three.js workbench renders five original stock cap
triangles and the **1,685-triangle** sample-supported reconstruction,
at equal camera, scale, lighting and finish. Neither picture is a new
in-flight scene. The right-hand gaps mean unmodeled support, not openings
in the real building. No modern wall, cladding, structure or terrain is
inferred. The approved simulator scene remains unchanged.

**HOLD.** [The independent check](independent-evaluation.json) saw only
68 of 4,348 originally withheld eligible returns, or 1.56%; only six
1 m bins reached three returns, and the high level had only four held
returns. Over the narrow overlaps, absolute P90 was 0.0215 m (versus
16.07 m for the old slab), but that accuracy does not generalize to
the rest of the roof. The original spatial sampling fence and real
hole mask remain intact. Do not fit again against this now read-out
held cohort or install the relief over or under the previous roof.

The [source tests](README.md) remain unchanged. To re-create the
standalone workbench on a prepared checkout:

```sh
OUT=$(mktemp -d)
node /path/to/repo/node_modules/vite/bin/vite.js build workbench --outDir "$OUT/dist"
python workbench/capture-studio.py --dist "$OUT/dist" --chromium /path/to/chromium --out "$OUT/raw"
```

The [real browser receipt](render-receipt.json) is for software
WebGL presentation only. It is not a GPU frame-rate benchmark or
flight visibility proof. The archived PNG is represented here by a
re-encoded image for documentation; no third-party imagery was used.
