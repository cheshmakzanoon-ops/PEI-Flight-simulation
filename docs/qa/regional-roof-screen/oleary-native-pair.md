# O’Leary’s flat stock roofs, checked in flight

![Two original Chase crops and their corresponding registered roof pixel masks](oleary-complete-comparison.webp)

The recovered replay finished both prescribed snapshots on the existing
O’Leary railway departure. The aircraft travelled **204.13 game metres**
between them. There was no camera aiming, route editing, changed mesh
or new point cloud in this rendering check.

| Stock roof record | 18.078 seconds | 22.067 seconds |
| --- | ---: | ---: |
| q20213 / 124 | 550 native roof pixels | 3,463 native roof pixels |
| q20213 / 180 | 266 native roof pixels | 2,087 native roof pixels |

Both old stock caps were exactly flat in the actual rendered buffer,
including the true indexed batch with the existing authored station
and earlier compound shapes. The existing program submitted the same
queue and cost with and without the temporary diagnostics, and
restored the original image exactly. The two colored roof masks did
not overlap. Every pixel in either mask fell within the closed
projection of its exact original roof triangles, with no padding or
outside changes.

The [original paired receipt and compact framebuffer evidence](oleary-complete-pair.json)
and [independent geometry/optics check](oleary-pair-independent.json)
show why these two roofs are useful geometry candidates. They do not
establish the physical roof shape, exterior finishes, current condition
or a gameplay change. The original one-frame timed-out experiment
remains separate and is not substituted for either finished frame.
