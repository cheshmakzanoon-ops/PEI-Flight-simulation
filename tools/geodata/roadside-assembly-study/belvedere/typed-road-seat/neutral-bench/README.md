# Belvedere road contact: renderer geometry check

The controlled before/after comparison rendered the exact baseline road and
terrain buffers with intentionally **untextured, unlit** materials. In both
modeled overhead views the replacement road edge moved down a median 2–3 pixels.
A fixed low side-view diagnostic gave a 7–8 pixel change. These are geometry
measurements in an isolated test, not in-flight game quality, smoothness or
performance claims. The isolated scene is not installed in the player.

All three views use the same five stages: original unindexed mesh, bit-identical
indexed identity, seated replacement, replacement repeated, then original
unindexed restored. The original, identity and restored canvases were
byte-identical; the replacement and repeat matched too. Both modes used two
actual draws in this small scene: one ground draw and one road draw. There were
37,508 prior triangles and 37,542 fitted triangles. No pixel changed outside
the signed road footprint union in either independent projection check.
Both old and revised rendered scenes retain opaque alpha.

| Static diagnostic | RGB pixels changed | Strong, isolated silhouette evidence |
| --- | ---: | ---: |
| Modeled view 190 | 6,324 | 2,165 |
| Modeled view 240 | 9,404 | 4,804 |
| Extra low side angle | 19,848 | 13,713 |

[Old neutral side view](evidence/desk-lateral-old.png) ·
[New neutral side view](evidence/desk-lateral-candidate.png)

A pre-existing pointed pale notch is still visible in both low side views.
Center-ray checks at its interior encounter the terrain and no front-facing
road triangle, surrounded by original road rows 12771 and 12774 on opposite
sides. This is a modeled plan gap, not a new slit caused by lowering the
road or proof of a gap on the real street. No repair of the joint is included.

## Exact replay limits

The independent reports pin the compiled source, camera, native buffer
receipts and raw images. The replay scripts accept the earlier signed
locally regenerated model data and the exact stored native RGBA. They report
normalized top-down pixel evidence and check no-padding projection support;
they do not open a browser. See the parent prototype for data provenance
and geometry reproduction. The separate original full-game Belvedere flight
did not get past scenery setup, so there are no in-flight result images,
game-material claims, arbitrary geometry mounting or release gates implied here.
