# Seacow Head: detached red-clay coast study

![Two actual neutral Chase poses with the stock bank and the original V1 material in matched views](moving-clay-comparison.webp)

This first material study passed the technical isolation check but did
**not** pass art review. The more red and darker bank is a real native
game image, not a composited background. Its regular vertical pattern
still looks like a retaining wall at flight size. No bank geometry or shoreline change shipped from this first study.

The seven exact stock quads follow about **317 m** of the old game bank
near the Seacow Head Lighthouse. The [Parks Canada heritage record](https://www.pc.gc.ca/apps/dfhd/page_hl_eng.aspx?id=16732)
describes red clay soil banks at this site. Historical CanCoast record
76706 records till, not a claim of exposed sandstone or present-day
sediment at each metre. The palette and surface pattern are original
and contain no borrowed pixels. The broader dated shape screen did
not qualify a continuous model reconstruction. Do not treat the existing
geometry as a surveyed or modern cliff.

| Ordinary Chase pose | Material pixels changed above six RGB levels | Any changes outside the independently projected signed face |
| --- | ---: | ---: |
| 16.022 s | 3,292 | 0 |
| 18.044 s | 5,945 | 0 |

The aircraft moved **102.4 m** between samples. All marked wet/margin
and true neighboring pixels were unchanged. Ocean, original ground,
lighthouse, existing building, roads, and foliage submitted in the same
order. The candidate added no draw or triangle to those frames. Stock
and restoration were byte-identical, including alpha. The old pale
line is still present; it was not repaired by changing colors.

Read the [independent projection and appearance receipt](independent-review.json)
or [rebuild the detached comparison](../../../tools/art/seacow-clay-study/).

### Sparse filtered trial

A separate version leaves the original mesh and its position/UV buffers
literally in place and encodes the signed flag and bank distance from
vertex ordinals. The [same-frame independent comparison](sparse-independent-review.json)
confirmed both native mask palettes were identical to the dense version,
with zero spill onto the old wet margins or other faces. Filtering small
details improved how the shader is sampled, but did **not** remove the
retaining-wall look. This version is not in the playable build either.
The [engineering notes](../../../tools/art/seacow-clay-study/sparse/)
document the original buffer sizes and exact replay instructions.

[Why the old pale shoreline line is still present](stock-sky-gap.md)
documents a different scene defect and two held geometric repairs.

### Aperiodic clay trial

![Second ordinary Chase view at native scale: stock bank above and the filtered clay trial below](aperiodic-clay-comparison.webp)

V3 broke up the repeating pattern but missed the predeclared brightness
limit on the first flight frame (14.7032 codes of median darkening
against a limit of 14). The test stopped there without a second shot.
V4 is a distinct, lighter alternative. It accounts for the projected
size and direction of small marks instead of repeating equal-width
grooves. Two actual 1200 × 760 views, 100.7 m apart in ordinary flight,
passed the original isolation and brightness gates.

| V4 native time | Pixels changed above six RGB codes | Median darkening, 8-bit codes | Any RGB change outside the exact owner mask |
| --- | ---: | ---: | ---: |
| 16.078 s | 3,115 | 12.57 | 0 |
| 18.067 s | 5,600 | 13.06 | 0 |

The independent review accepted the appearance as a **detached material
study only**. The flat silhouette and the pale stock sky gap are still
visible. None is enabled by default. The later [explicit Chase preview](optional-preview.md)
uses only V4, without the earlier variants. The old
geometry, water, road, foliage, lighthouse and stock draw queue were
unchanged in the comparison.

[Independent V4 review](aperiodic-independent-review.json) ·
[Native V4 fixture receipt](aperiodic-native-receipt.json) ·
[V3 hold receipt](aperiodic-v3-hold-receipt.json) ·
[Reproduce the aperiodic variants](../../../tools/art/seacow-clay-study/aperiodic/)

See [one nearby roof checked against held historical laser data](../seacow-gable-168/)
for a separate geometry test. Neither the clay option nor the local
shoreline evidence alters that building.
