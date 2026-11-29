# Kings woodland foliage: source and transport only

Is there enough *existing* leaf surface to test whether original 3D crown-lobe directions improve its lighting? Yes on the four already-recorded Kings flight views. No one has yet rendered a new tree for this study; the simulator remains unchanged. This does not reopen the [failed branch-material replacement](../kings-woodland-source-material/README.md).

We reused the nine persistent original trees from the [original four-view flight](../kings-woodland-old-roles/README.md). The disappearing fourth late tree is not included. Both real stock viewing-angle layers had to classify the same native footprint as foliage under the locked source rule. The six early trees offered **371–1,011** conservative foliage pixels at their primary view. The three late trees offered **515–974**. At their real advancing companion all nine still cleared the fixed size-and-continuity gate. These are old pixels under a prescribed source filter, not samples of a rendered alternative.

The project’s existing synthetic tree generator emitted 69,148 foliage points across the four templates. A passive observer captured the direction used to place each point within its original synthetic lobe; leaf positions, radii, bark strokes, colour and source RNG output were unchanged. This is an artist's lobe direction, not a surveyed leaf, species or blade normal. We used the existing crown dimensions, spin and sun for **128,292** per-root source comparisons.

| Representation | Worst same-sun cosine error | Worst angle | Decision |
|---|---:|---:|---|
| 2×16-bit octahedral | 0.00005673 | 0.003723° | Hold: cosine exceeded 0.00003 |
| Literal 3×Float32, integer lookup | 0.0000002057 | 0.000008483° | Pass: CPU source transport only |

The angular ceiling remained 0.008° in both tests. The second result uses a sampled-only 256×271 RGBA32F table, 1,110,016 bytes including padding; the fourth component is an exact original lobe identifier. Only its generation recipe and checksum are stored here. The Node recorder verified the genuine Three.js upload dispatcher handed both immutable, nearest, single-level textures the intended original words. It **did not** create WebGL or prove a device sampled those words.

[What must stay unchanged](UNCHANGED-PIXEL-CONTRACT.md) describes the one possible optical lever: replace only the stock dynamic diffuse response on fully qualified foliage, never wood, alpha, depth, terrain, other vegetation, or shadow. [Transport verification and its limits](NONOPTICAL-TRANSPORT.md) distinguishes the CPU result from a possible non-rasterizing native utility. [Replay the compact study](../../../tools/qa/kings-foliage-lobe-transport/README.md).

A separate [native transport check](native/) then tested the exact sampled
table and refusal rules in WebGL2 without rendering. No real canopy filtering
or revised woodland lighting has been qualified by that test.
