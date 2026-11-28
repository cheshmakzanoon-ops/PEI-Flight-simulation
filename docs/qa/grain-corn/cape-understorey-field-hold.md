# Cape Tryon | Whole-field ground response HOLD

The [paired foliage test](cape-far-paired-hold.md) looked like separated
clumps. This test instead shades the original opaque terrain across the
verified 2025 grain-corn field (AAFC coverage class 147, field ID 18518).
It changes only the lighting-stage RGB on the old regular near terrain.
It does not add stalks or texture cards, infer row direction, modify surface
height, or claim reconstruction of the field’s condition.

During the normal 1200 × 760 Chase-camera departure:

| Distance traveled | Exact 4-sample marker pixels | Pixels changed by more than 2 RGB codes | P99 absolute display-luma change |
| ---: | ---: | ---: | ---: |
| 978.881 m | 147,990 | 112,511 | 5.35 |
| 1,021.805 m | 124,951 | 102,640 | 5.28 |
| 1,850.846 m | 0 | 0 | 0 |

Both colors independently mark the same visible signed support. Either
marker erases every authored difference, alpha did not change, and patched
neutral and restoration match the exact original. A separate CPU
projection clips the **submitted** regular triangles against possible
bilinear contributors from the frozen 45 × 63 byte grid. Every authored
and marker pixel lies inside that conservative bound. At the last true
flight observation, the whole signed support was behind the camera
(maximum homogeneous W −559.226 with a 4 mm geographic allowance), and
all ten raw frames are identical. That is not a forced timeout or a
manually disabled effect.

[First natural-scale comparison](cape-understorey-1-1x.webp) ·
[Second natural-scale comparison](cape-understorey-2-1x.webp). Stock on top,
test below. Only the crops and their separators were assembled; the two
underlying captures are not resized or recolored. **Hold for the product.**
The subtle green variation has no obvious painted perimeter but still reads
as soft terrain, not recognizable field structure. Do not raise the gain to
cover the absence of actual surface structure.

[Summarized receipt](cape-understorey-receipt.json) ·
[Conservative projection checker](cape-understorey-projector.py).
The checker accepts a retained native capture receipt with its hashed source
buffers and images, followed by the frozen `cape-authorized-field.u8`.
Full raw frame and buffer bundles are not redistributed here. The signed
coverage is a derived project mask from the same field data already used by
[World Sources](../../WORLD.md), not imagery. Contains information licensed
under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
