# Broadway west sidewalk | cast-mineral finish

**The revised material passes. The streetscape does not.** It gets rid of the
old black, stitched-looking edge and reads as low-contrast cast concrete in
both normal-size captures. The north tip still finishes in a hard square
against undifferentiated ground, and the side-street approaches still read
as disconnected strips. That is a visual hold, not a released update.

Each row shows the original world, previous finish, and revised finish, in
that order. The crops are unscaled and all three panels came from the same
advancing frame and original terrain, houses and roads.

| Actual natural crossing | Appearance at 1× | Darkened side-support samples, old → new | Side luminance, 10th percentile |
| --- | --- | ---: | ---: |
| 193.136 m | [Middle and north](evidence/190-original-legacy-cast-1x.png) | 381 → 69 | +17.00 codes |
| 238.465 m | [North and end](evidence/235-original-legacy-cast-1x.png) | 311 → 59 | +17.21 codes |
| 334.243 m | No path geometry drawn; exact original pixels | — | — |

Possible-side samples are an independently screened subset, not measured
pure side pixels of the physical sidewalk. The change was confined to the
same ground-seated 396 vertices and the original three mapped runs. No
bridge over the side street, ramp, reshaped tip, width evidence, road repaint
or substitution of scene geometry was introduced. The model adds restrained
aggregate, damp-weather color, soft transverse joins and an upper-normal
approximation at unresolved shoulders; the cap, outline and opacity are
unchanged. At the exit its geometry clips completely and the native original,
active, repeat and restored reads agree byte for byte.

The independent reviewer examined the full frames and unscaled panels, not
just samples. The original asset is still visibly too schematic at the ends;
a different finish alone cannot fix the approach geometry and surrounding
street context. The experiment ran in the optional downward Scenery view, in
Three.js r187 at 1200 × 760 and four samples, not in Standard. It is not
installed. [Exact native summary](evidence/NATIVE-SUMMARY.json) ·
[Independent numeric replay](evidence/INDEPENDENT-NUMERIC.json) ·
[Previous native flight](../north-matched/) · [Plan provenance](../README.md).

With the repository’s pinned dependencies, run the six offline material tests
with Node 24:

```sh
cd tools/art/broadway-west-walk/continuations/cast-mineral
node --no-warnings --experimental-transform-types --test cast-mineral.test.mjs
```
