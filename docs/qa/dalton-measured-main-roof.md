# Dalton Hall’s measured main roof

The optional campus session tests a four-plane main roof on exactly one signed Charlottetown building. It is a virtual sightseeing start, not a route for real aviation. The simulation, terrain, base footprint, lower wall toes and surrounding Stock buildings remain unchanged. The active massing uses the existing generic building finish, **not** the [authored Dalton exterior](../../tools/art/dalton-hall/README.md).

![Matched native close frames: old extrusion left, measured hip right](../../tools/qa/dalton-main-hip/dalton-old-new-1to1.webp)

The crop is shown at native size. Both full source frames came from the same camera and moving flight tick. The comparison used a separately prepared scratch host, and the accepted result was restricted to the authenticated Dalton mesh.

| Actual distance from start | Original cap pixels | Original wall pixels | Changed RGB pixels | Outside original and replacement geometry |
|---|---:|---:|---:|---:|
| 205.04 m | 86 | 1,225 | 1,147 | 0 |
| 323.45 m | 401 | 4,017 | 3,106 | 0 |

The old and candidate used the same material and draw queue, with the existing six attributes on six direct native buffers. Each of the saved old and new drawing buffers matched its full source bytes. The aircraft control and full alpha were unchanged, and restoration was exact. The one changed tile added 52 triangles and no draws in the two matched views. This is not a hardware performance benchmark or proof of visibility from other routes.

The 1 m federal HRDEM cell partition used 86 withheld roof cells. Median and 90th-percentile absolute error dropped from 1.64/3.28 m to 0.15/0.74 m. These are spatially withheld cells in the same source product, not an independent 3D site survey. The roof seats on the signed original footprint and unchanged lower wall rail. The opt-in scope and the physical source tests independently reject mismatched packets or unsupported terrain.

The earlier test that passed an alternate geometry only into Three.js’s direct draw call is independently **held**. That approach produced missing neighboring geometry because the substitute did not enter Three’s normal buffer upload. In the accepted test, the alternate was first seen naturally by Three during its ordinary scene traversal. Its actual bound buffers, output, peer geometry, and subsequent stock restoration were rechecked. The two observations are not interchangeable. See the [compact native evidence](../../tools/qa/dalton-main-hip/native-receipt.json).
