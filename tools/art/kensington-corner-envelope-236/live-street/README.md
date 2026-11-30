# Kensington | Original road and verge renderer

The detached material is being adapted to the actual simulator, not pasted
over it as a new road mesh. The road variant targets eight existing triangles
in the signed Kensington road tile. It keeps the existing paving maps,
normals, coverage, and road height. The separate verge variant works on the
original terrain alongside the road. Neither adds a mesh, draw, texture,
curb, traffic marking or collision change.

The [private original-scene boot](pilot/PREP-RECEIPT.json) confirmed that both
original residents were recognized after stock Dispatch drew. No materials
were switched in that test, and it did not render an improved street.
The regular application still renders stock roads. The road and verge
switches are off until a real native comparison proves that the neutral
shader returns the exact original output. Those checks are separate from the
detached [asphalt art result](../asphalt/).

The [source and selected validation receipts](source/) cover typed ownership,
shader interfaces and the signed lane chart. The [pilot overlay patch](pilot/)
only adds the read-only preparation path to the separate
[two-size building pilot](../flight-pilot-v2/). The archive does not ship a
native capture fixture, compiled browser assets or any active preview.
