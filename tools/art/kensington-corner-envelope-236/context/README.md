# Kensington | original virtual ground and street contact

This is a matched **detached** exterior comparison. Both versions use
the same 76 × 74 m crop of the old simulator's regular N112 ground and
the same section of the existing NRN road mesh. The only modeled building
change between the two studio arms is the whole authored corner model
instead of its plain original-outline GLB. Neither is the original
flight material. No ground elevation, road position or camera changes
between these two arms.

[Plain outline on the same virtual terrain](evidence/street-control.png) ·
[Full corner on the same virtual terrain](evidence/street-finish.png) ·
[From the road](evidence/fromRoad-finish.png) · [Entry in contact](evidence/entry-finish.png).

The studio pedestal from the earlier isolated view is gone. At the entry,
the lower part of the revised threshold meets the retained virtual
ground and its top remains visible above it. The road is exactly the
older virtual shape here, including its 0.09–0.56 m gap over the terrain.
This is evidence of a simulator road-contact problem, not surveyed
pavement height. The land color and local lighting are illustrative;
neighbors, scenery and original road-surface shading are not reproduced.

The [signed geometry crop](DETACHED-CONTEXT.json) contains 18 upward floor
triangles and 10 original-road triangles selected by straight clipping.
The road retains its original vertex colors. The
[three matched native camera pairs](evidence/receipt.json) were measured
at 1200 × 760 and four samples. Nothing from the studio is installed in
the playable map.

## Reproduce locally

Restore the standalone model in [the source studio](../studio/) first.
From this directory, create `public/models` and copy both exact
`broadway-236-{corner,control}.glb` files from the restored studio.
Install the pinned repo dependencies at the repository root. For this
directory the original local build command was
`../../../../node_modules/.bin/vite build`. Serve the result on loopback
with `?mode=control|finish&lens=street|fromRoad|entry`.
`build-crop.py` additionally requires the exact preserved browser
capture from which the ground/road and original wall body were identified.
