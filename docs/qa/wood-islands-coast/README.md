# Wood Islands stock shoreline | sky slit reproduced

The pale line along the angular foreground shoreline in the normal harbour pass
is not all foam. At the first observed native Chase frame, two literal GPU
marks for each old receiver identify an actual narrow sky exposure between the
old terrain, sea and curtain. This was a stock render diagnostic. No wall,
water or terrain edit has been enabled.

![Stock shore on the left, decoded independent native role counts on the right](old-receivers-first-1x.png)

The first matched comparison is at 282.928 m traveled. The right crop uses
brown for curtain, green for land, dark blue for ocean and pale blue for sky.
Only the false-color role view is recolored; both sides are 1:1 native pixels.

| Original role | Native samples in the first 272 × 228 aperture |
| --- | ---: |
| Curtain | 27,143 |
| Regular N112 terrain | 143,400 |
| Ocean | 76,911 |
| Sky | 610 |
| Unclassified | 0 |

142 screen pixels have four original sky samples. Independently tracing those
pixel **centers** through the exact captured view and projection, all 142
cross the same original regular land triangle at 3.810–4.602 m. The original
signed raster result there is negative (−0.629 to −0.002 m in mask units).
Every farther actual ocean-plane intersection has a nonnegative mask value
(+0.005 to +3.307 m). The old terrain and water shaders thus discard the
corresponding sides, while none of the center rays intersect the old opaque
curtain triangles. Both classifications can be correct while the straight
stock curtain fails to fill the combined view.

At the [second view](old-receivers-second-1x.png), the same aperture is
mostly terrain. 22,063 samples are unclassified by these four role probes
and are not assigned to a road or building by inference. The genuine late
view at 643.785 m restores exact stock in all ten captures. Both early
frames keep original alpha and exact neutral restoration.

See the [native receipt](native-receipt.json) and [ray diagnostic](sky-rays.json).
The optional [trace script](trace-sky-sliver.py) accepts a retained raw native
capture bundle and the repository root. It uses exact packed native position words
and the known regular plane topology. Center rays are not a reconstruction of
the four individual device sample locations. The first offending curved mask
cell is not a site survey. A narrowly fenced additive test must conserve
original water, land and curtain samples; it must not change shoreline
classification, terrain elevation, roads or player contact.

The separate [original bank material studio](../../../tools/art/wood-islands-bank-study/)
compares matte sediment, edge relief and moisture in a synthetic rig, not
in these old terrain or curtain pixels. It cannot fix the measured coverage
slit or classify the real bank. No renderer imports it.

The [one-cell sky-closure trial](closure-study.md) replaces 616 of 677 old sky
samples in an ordinary native flight capture without altering the old
water, terrain or curtain coverage. It is a separate render-only
experiment, not enabled in the game.
