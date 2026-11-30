# Broadway west sidewalk | weathered finish

**Detached scenery study, not installed in the simulator.** This version
keeps the literal mapped western centerline, its 163 m modeled length and
the same 174 position, normal, UV and role records. It changes only the
appearance of the existing test object: subdued aggregate, broad
weathered variation, and two color-only end transitions. Width, grade
and material remain modeled choices, not a survey. No opposite sidewalk,
curb or remaining unverified path is manufactured.

| Actual distance | Same-frame original / weathered | Clean strong RGB changes |
| --- | --- | ---: |
| 128.00 m | [Compare at 1×](evidence/126-weathered-pair-1x.png) | 1,090 |
| 133.01 m | [Compare at 1×](evidence/132-weathered-pair-1x.png) | 1,217 |
| 181.44 m | [Compare at 1×](evidence/181-weathered-pair-1x.png) | 2,424 |
| 187.57 m | [Compare at 1×](evidence/187-weathered-pair-1x.png) | 2,489 |

Each pair is cropped at native pixel scale without recoloring or resampling.
These are actual first crossings in a detached virtual departure with
the existing downward Scenery lens, not default Chase. Supported ground,
trees, pavement and protected old objects remain unchanged. The original,
neutral and restoration arms matched exactly; the new material left alpha
and pixels outside the checked physical aperture unchanged. The signed
original draw roster was retained. Existing shade can composite over the
separate path, but was excluded from clean counts.

The study surface falls near the adjacent road’s brightness instead of
reading as a nearly white strip. In these four clean samples its median
brightness was about 99–101 of 255, against 70–72 for the previous ground.
The old failed material’s 163–165 bright strip came from a separate
earlier flight, and remains [rejected](../evidence/matched-appearance-hold/).
At this height the modeled walk can still look straight and simplified, with a faint stippled edge and isolated ends. An independently checked connection to neighboring walkway or lot edges is still missing.
No construction joints, width, current material, location beyond the
mapped interval, or release support is asserted.

[Native independent check](evidence/INDEPENDENT.json) ·
[Exact crop and tone summary](evidence/CROPS.json) ·
[Original source registration](../README.md)

The distinct first weathered attempt stopped before the artwork submitted:
its GLSL used a reserved identifier. A grammar-only rename and earlier
linked-program verification preserved the appearance math and native
matrix gates. The current four matched cuts are the first successfully
submitted weathered artwork, not a retouch of earlier frames.
Exact terminal receipt SHA-256:
`530ad7179ebe48f6be5c22d089fde354b31ce3e14813ff051fdad8894089a8bc`.

For the original material source and filtered-end controls, run from the
player root with the locked dependencies:

```sh
node --experimental-strip-types --test tools/art/broadway-west-walk/weathered/weathered-material.test.mjs
```

The modeled path is derived from [OpenStreetMap](https://www.openstreetmap.org/copyright)
under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Source notice
and exact geometry preparation are documented in the [parent study](../README.md).
No source-map or other third-party image pixels were used.
