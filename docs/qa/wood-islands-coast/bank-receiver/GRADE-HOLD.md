# A new slope cannot be pasted over the old ground

The source segments tell us *which bank* is visible, not how to fix the shape. We compared a prospective mesh made from dated, 1 m bare-earth pixel centres with the original N112 tile actually submitted by Three.js. The old position and element buffers, the linked model matrix, and the packed Float32 X/Z were replayed. Both new and old surfaces are explicitly triangulated. The new triangles are intersected with every old triangle they overlap, evaluating the linear height difference on the boundary of every intersection instead of just testing their vertices.

| Dry candidate set | Source triangles | Wholly >25 cm below original ground | Wholly >25 cm above | Cross the old height | Exposed boundary vertices >1 m away |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1,911 conservatively old-dry native-grid cells | 3,822 | 3,278 | 359 | 99 | 405 / 455 |
| 1,031 cells with every raw DTM corner also >25 cm above simulator sea | 2,062 | 1,518 | 359 | 99 | 343 / 393 |

For the first set, the candidate-minus-old height ranges from −5.010 to +3.540 m; the exposed-weld median is −4.044 m. For the second, the range is −4.754 to +3.540 m, with an exposed-weld median of −3.786 m. The second set is an additional simulation compatibility filter. It is not a real wet/dry classification. Both calculations apply the ordinary **+0.12 m ground lift** to the dated DTM. The **+0.72 m old curtain lift** has no role in this regular-terrain comparison.

This is why a simple additive mesh, a hard edge cut, or a bank-material swap is insufficient. Much of a new mesh would be buried from above; some crosses the old surface, and the exposed perimeter would miss old ground by metres. These vertical facts do not claim visibility from every oblique camera. A real geometry replacement must solve the terrain join and intentional occlusion transfers, preserve old wet/dry ownership and subscribers, and clear a new native visual/depth test. A single four-direction grid boundary pin is present in each tested mask; do not connect diagonal polygons via a fabricated bridge.

[Full old-dry table](grade-atlas-only.json) · [Sea-compatible table](grade-strict-render-height.json) · [Frozen comparison assumptions](GRADE-PRELOCK.json). Re-run alongside the sibling WDD1 cells and the retained real GPU and official source windows:

```sh
python3 compare-native-grade.py . /path/to/native-paired/receipt.json /path/to/dated-window atlas-only
python3 compare-native-grade.py . /path/to/native-paired/receipt.json /path/to/dated-window strict-render-height
```

GDAL/OSR and NumPy are required. The script checks the original full native P and EBO and expected topology before calculating. It renders no image and does not consume a watercourse feature or a replacement material.
