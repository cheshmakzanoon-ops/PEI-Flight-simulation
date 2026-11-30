# Ordinary building envelopes · material lab

This is a **detached art lab**, not a patch to the playable scenery. Neither
the regular departure nor map loads it. It addresses the same uniform
window grid appearing on houses, rows and large blocks. V2 keeps the stock
roof and wall triangles and gives each form a distinct architectural rhythm:
paired sash and a quieter wall on the pitched house, a differentiated ground
floor on the long mass, and framed bays, a base and a cap on the tall block.

The fixed synthetic envelopes use the actual Three.js mesh emitter and
original shader from the application, not a hand-drawn approximation. The
left image is original and the right is V2. The images are cropped out of
actual WebGL frames at 1× without color edits or resampling.

[Near](evidence/near-pair-1x.png) · [Ordinary distance](evidence/middle-pair-1x.png)
· [Oblique](evidence/oblique-pair-1x.png) · [Wide](evidence/wide-pair-1x.png)

The four sets use four raster samples per pixel. Raw PNG controls match
exactly for original, linked gain zero, gain one with no eligible surface,
and restored original; both active renders also match exactly. The projected
eligible-wall screen found no change outside its conservative tolerance.
This does not prove movement, native scene ownership, roof accuracy, or
photorealism. The stock mass still needs ground, openings with real depth,
and more varied materials. No real building use, painted address, or
doorway position is inferred, and no third-party photo pixels are included.

- [Native lab results and raw-image hashes](evidence/NATIVE-LAB.json)
- [Exact sealed workbench and instructions](sealed/README.md)
- [CPU setup, stock geometry and matrices](sealed/LAB-CPU.json)

To rebuild against the exact existing engine, install the locked player
dependencies first and run `bash tools/art/ordinary-envelope-lab-v2/replay-from-player.sh`
from the player directory. The script uses scratch, checks the pinned files,
rebuilds the sealed output, and runs the offline tests. It is not a game
launcher or a WebGL test.

[Actual Georgetown matched-flight comparison](evidence/georgetown/README.md),
archived separately from the synthetic lab and not installed in the game.
