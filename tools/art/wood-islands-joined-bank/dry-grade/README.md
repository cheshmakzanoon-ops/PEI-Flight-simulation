# Wood Islands dry terrain | roads, foundations and collision

The wider ground experiment lowered the visible bank while the aircraft
still touched the old, higher surface. It also covered part of a road.
This revision keeps the existing sea, shoreline faces and covering rule.
It only replaces ground where the original continuous atlas says land.
The 2020 survey informs the new relief; it does not establish a present
shoreline or tide level.

![Original Wood Islands flight alongside the dense dry variant from the same camera and frame](dry-bank-flight-1x.webp)

[Native scene receipt](native-dense-flight.json) for the dense 30 m
transition: observed stock ocean and coast-face visibility remained
identical at 1200 × 760. The original scene restored pixel-for-pixel.
The diagnostic tagged visible pixel contributions, not the full
subpixel depth buffer.

[Reduced mesh in a second native flight](adaptive-bank-flight-1x.webp)
and its [receipt](native-adaptive-flight.json). It also kept both
water-role pixel sets and their original unmarked RGBA exactly at that
pose. Each image pair is camera-matched inside its own capture; the
two pairs are not the same frame as one another.

## What changed

- **Dry land only.** Sixteen complete original grid cells have a minimum
  old signed-land value of **+3.739 m**. The test splits each cell at the
  parent texture's texel centers and checks all bilinear partition corners.
  The replacement reuses all 20 original vertex-ID edges along its outer
  rim; 25,056 old faces and all exterior wet cells are unmodified.
- **Joined without the sharp rim.** A 7 m transition made an artificial
  scarp in a normal Chase view. The 30 m land transition keeps the original
  border and avoids the steepest new grades from that early attempt.
- **Road and wall clearance.** The five intersecting road records were
  checked on the actual Float32 ribbon footprint, before fragment coverage.
  No formerly clear road area is geometrically covered beyond
  floating-point roundoff in the [continuous test](road-overlap.json).
  The three nearby original building wall perimeters retain their
  feet within 4.5 cm of their old ground at the [sampled points](footprint-walls.json).
  These are checks against the simulator's assets, not a survey of the buildings.
- **A smaller asset.** The dense replacement is 23,658 triangles. The
  compressed model uses **5,398**. Comparing all straight triangle
  intersections, not just a point grid, found a maximum vertical deviation
  of **0.118 m** from the dense model. The [comparison](continuous-comparison.json)
  gives the exact geometry fingerprints and the point of maximum difference.

## Collision and what is not installed

Inside the supported dry mesh, the proposed contact height is the
triangle height plus the old contact-to-visible offset, eased to zero
over a separate 7 m interior margin. At the outside rim the original
triangle and the original contact meet. Wet contact continues along its
original code path. In the 30 m dense study, actual application
`World.surface` probes exercised the stock queries against this decision,
including exactly unchanged wet results. These probes are not landings.
The current game does not yet install this model or change its collision.
It still needs a paired renderer/physics commit in one frame when the
resident terrain changes.

## Asset format

The [WDP1 delta](wood-dry-grade.wdp.gz) is 37,509 compressed bytes.
It contains new vertices and replacement elements, not a copy of any
original vertices or exterior faces. [The decoder](reconstruct.ts)
requires the exact original 113 × 113 vertex grid and original index
order from the Wood Islands capture; it verifies the raw and assembled
array fingerprints before returning. No simulator code requests this
file. Repeat the bounded decoder check with the original pinned
native capture, Node 22.12 or later, and no network:

    node --experimental-strip-types check-delta.mjs /path/to/native-capture-directory

The expected lengths, hashes and cell addresses are recorded in
[its manifest](delta.json).

Derived elevation: [Natural Resources Canada HRDEM](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995)
under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
The surrounding ground, road and building data are the project's
previously attributed atlas assets. No photographs, source point cloud
or source raster files are packaged here.
