# Georgetown woodland: restoring distance to the tree belt

This was the original detached comparison. A separately tested [explicit Georgetown Chase flight option](flight/README.md) is now available; plain Standard still uses the original leaves.

![Two Georgetown views, stock on the left, matched woodland lighting on the right](ordinary-comparison.webp)

Look at the woodland beyond the aircraft, not the trees nearest its wings. In the original **Georgetown harbour** Chase views, those distant leaves kept their saturated local colour while the adjoining ground softened into the air. This rendering study gives the leaves the same small, distance-dependent contribution from the sky already used by the terrain. The near trees remain untouched. Both panels show original pixels at 1:1 scale; no exposure change or contrast enhancement was used.

The trial covers forest stems in one 576 × 576 game-metre box. It does not put a flat tint on the area. For each surviving leaf fragment, it uses the real distance to the camera and the fragment’s elevation, before the existing ACES tone mapper. A 72 m blend at the boundary and a protected close range avoid a hard colour rectangle. The original canopy texture, sun response, shadows, placement and alpha-tested holes remain intact. The ground, water, buildings and airplane use their original materials.

| Normal Chase | Visible canopy pixels | Fully covered tree pixels | Fully covered pixels changed by >2 levels | Any change beyond signed foliage |
| --- | ---: | ---: | ---: | ---: |
| 14.044 s | 13,063 | 12,257 | 10,700 | 0 |
| 18.000 s | 25,798 | 24,387 | 21,062 | 0 |

The aircraft moved 199.42 game metres. At the two positions, 1,171 and 1,264 existing eligible stems were actually submitted, out of 1,281 possible in the signed generator. The larger pixel counts measure leaves that were genuinely visible, not places where a tree might have projected. Resolved four-sample coverage signatures and the whole framebuffer alpha stayed identical. Fully covered near controls (12,093 / 115,815 pixels) and unrelated distant controls (13,365 / 10,879) stayed identical too. A separate geometric check found no changed pixels outside the original projected cards clipped to the exact world boundary.

**This is the detached art study, not a change to Standard.** The result is subtle atmospheric depth, not new trees or a photographic reconstruction. These densities and colours describe the existing simulation, not weather at the site. The underlying current-in-game trees remain textured cards.

[Verify the archived differences or run the real local renderer](../../../tools/qa/georgetown-woodland-air/README.md).
