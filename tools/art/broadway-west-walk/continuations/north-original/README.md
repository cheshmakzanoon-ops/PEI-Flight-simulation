# Broadway west sidewalk | northern flight, original scene only

The shorter western comparison did not meaningfully cover the northern run.
This separate, real local flight used the existing Scenery lens, unchanged
flight controller and original town, roads, terrain and trees. No experimental
sidewalk was drawn. It verifies the source and original ground recipient for
a later comparison, not visibility or a game installation.

| First actual fixed flight cut | Source shape projected squares before scene occlusion |
|---|---|
| 193.136 m | Middle 1,895; north 1,490 |
| 237.332 m | North 3,175; no earlier runs |
| 334.243 m | Zero across all 132 triangles, even though the original road still drew |

These counts use closed screen squares wholly in the same hypothetical top
triangle. They **do not** tell us how many sidewalk pixels would survive
building, tree, shadow, aircraft or road depth. A separate conservative
check against the actual HUD leaves 934 early middle squares, 1,490 early
north squares, and 2,199 at the later north cut, still before occlusion.
The genuine original pictures show canopy over portions of the street
edge. The render needs a paired measurement before the new sidewalk can
be considered for the game.

The original N112 floor and signed regional road supplied the expected
actual position/UV/index or road buffers at all three cuts. The road's
linked projection and model-view were checked during the draw; those
specific words were not retained in the receipt. None of this tests the
current real-world sidewalk grade, width, crossings or material. The
virtual three-walk candidate still leaves the mapped junction gaps open.

[Exact local original native summary](NATIVE-ORIGINAL-SUMMARY.json) ·
[Separate source-triangle projection](unoccluded-source-projection.json) ·
[All three source-bound runs](../README.md).

This was a local Three.js r187 software WebGL test, 1200 × 760 at four
samples. No hardware or frame-rate equivalence, Standard flight, or
hosted deployment is asserted. Source way and topology are ©
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
