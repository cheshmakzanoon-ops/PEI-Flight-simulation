# Part of the white line at Seacow Head is missing ground, not missing water

This detached comparison restores the colour of **two already-present terrain triangles** to samples that previously showed only sky. In both normal Chase views it closes part of the pale line, without repainting the original water or reshaping the bank. **This is a graphics study, not a change to the playable shoreline.**

![Two pairs of original-scale Chase crops with the original bank on the left and recovered ground colour on the right. A small gap remains outside the tested area.](native-comparison.webp)

| Ordinary view | Real pixels changed | Previously entirely sky | Part sky, part unchanged bank |
| --- | ---: | ---: | ---: |
| 16.01 seconds | 84 | 54 | 30 |
| 18.08 seconds | 179 | 124 | 55 |

The aircraft flew 104.66 m between frames. The two image columns are **unscaled, unsharpened crops** of the same simulation instant. The four original water, sky, shore and ground diagnostic roles are stored separately from these ordinary colours.

## Where the colour comes from

The 2021 Statistics Canada PRUID11 land polygon is the original source of the simulator’s much coarser coast-distance texture. In this small area the stored vector still puts part of the *existing* ground safely inland where sampling the coarser texture discards it. This is a difference between two representations of one source, **not independent survey confirmation**. The true pre-existing near-grid faces are 22034 and 22035 of tile 8-14. Their vertices, heights, normals, UVs and original aerial/material shading are unchanged. Within their actual cell the vector’s safely inset polygon, original negative coast band and positive ground define a provisional **168.33–176.88 m²** before the camera/water and depth tests. Nothing fills that whole area indiscriminately.

The [earlier crest and inward-curve proposals](../README.md) remain rejected. This pass does not extend either old curtain. The source record, native sample masks, [independent camera/mesh review](independent-native.json) and [sealed replay instructions](../../../../tools/qa/seacow-sky-gap/retained-land/README.md) distinguish those approaches.

## Why existing water remains visible

The unmodified image is rendered first. Between its 212 opaque and four blended draws, a single extra draw reuses just the six original indices. It writes **colour only**, after checking the actual default framebuffer is forward, logarithmic, 24-bit depth with depth-clear value 1, range [0,1] and four-sample MSAA. The additional shader tests for equality with that real cleared depth; it cannot overwrite a sample whose opaque water or land already wrote nearer depth. It also verifies that the original ocean’s local signed source rejects water along the view ray at its own plane. No ground height, original masking texture or aircraft contact is edited.

Two red/green palette directions confirm that every sample the pass added was taken from the old sky, including where other samples in the same resolved pixel belong to the bank. Actual water coverage stayed identical; the original bank’s mixed-edge palette can differ by **one code** from rounding, not one sample. No transparent layer changed the affected samples, no alpha changed, and the complete old frames restored exactly. Both comparisons add one draw and two triangles.

## Not a collision or shoreline patch

The analytical bound and rendering proof apply to this exact local source and two cameras. The stock surface/contact path intentionally still uses its previous coarse classification. This cannot therefore be used to support a wheel, landing, low aircraft approach, current water level or present shoreline. A future high-air opt-in would need a separately validated camera/altitude policy, all material and texture identities, real opaque/blend ordering and default depth state, near-surface disable **before** physics or presentation, and loss/LOD/context cleanup. A partial visual gap closed here is not a complete repair of Seacow Head.
