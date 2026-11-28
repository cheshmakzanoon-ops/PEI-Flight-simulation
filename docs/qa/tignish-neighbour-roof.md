# Tignish: a measured roof in the ordinary flight

Choose **Tignish · neighbourhood pass** in Dispatch, then **Begin flight**. Look just left of the nose. The first house-sized roof beyond the church that previously read as a tall, flat block now has two slopes, unequal pitches and lower eaves. This is one reconstructed exterior envelope north of the church, not a model of the church itself. The original footprint, wall-foot line, roof colour and illustrative windows remain.

![Two moving Chase-camera views from the southeast, previous flat cap on the left and the 2020 LiDAR-supported ridge on the right.](tignish-neighbour-roof.webp)

## How much of the new roof is supported?

The 2020 Natural Resources Canada survey supplies the existing 503 m² plan, surface elevations and building-class laser returns. The **two-slope model** is an interpretation of those points, not a higher-resolution photograph. Of 34 local flat-roof candidates screened without seeing their held portions, five passed training and only **one** passed both geographic holdouts. The other 33 retain their original shapes.

| Check | Original or comparator | New envelope |
| --- | ---: | ---: |
| Cells withheld in two separate bands, 90th-percentile absolute height error | 1.55 m, best training-flat comparator | 0.058 m |
| Same 109 cells, compared with a tilted plane | 2.26 m | 0.058 m |
| 444 interior 1 m surface-model cells against actual rendered geometry | 3.18 m, original flat mesh | 0.19 m |
| 47 supported perimeter bins, 397 independent-of-fit native returns | Not used to fit the planes | 0.20 m, 90th-percentile absolute bin median |

The model and the surface mosaic come from the same historical acquisition, not separate dates. At a roughly 3.7 m stretch of the southwest eave, the model is about 0.83–0.98 m above the median native edge returns. Smaller roof features, materials, façades, building use and current condition are **not** established. The measured central ground differs from the game anchor by 0.09 m; at the eleven original corners the greatest difference is 0.22 m.

## What changes in the renderer?

Only the exact signed source row `q221232/158` can replace its old cap and upper-wall rim. The two planes are clipped to its existing outline, not layered above it. Their intersections split the old wall edges; the new lower endpoints follow exactly the old segment between original foot points. No annexes or textures are added. The complete tile gains **16 triangles, zero meshes and zero draw calls**. A changed archive, tile, row, known higher-priority shape, incompatible grade or unavailable digest keeps the previous form. Comparison/study modes remain untouched.

On the normal Tignish launch, two unpaused Chase views 66.05 m apart changed 1,852 and 4,537 native pixels. Full-scene ordered draws, all alpha values, and the restored frame matched. An independent per-owner marker for old and new geometry and a projected geometric bounding box left zero unexplained exterior pixels. This certifies the visible geometry on that pass; it does not certify full-town realism.

[Bounded source data, licences, predeclared rejection gates and reproduction](../../tools/geodata/tignish-roof/README.md) · [Machine-readable results](tignish-neighbour-roof.json)

For the optional browser replay, install the normal game dependencies and a Python environment with Playwright, NumPy and Pillow. Run against a complete signed checkout:

```sh
python tools/qa/tignish-neighbour-roof/replay.py --repo . \
  --out "$(mktemp -d)" --chrome /path/to/chromium
```

The harness builds in the private output directory, exercises ordinary **Begin flight**, and restricts browser HTTP requests to its ephemeral localhost run. It does not add debug hooks to the shipped app or change the checkout.
