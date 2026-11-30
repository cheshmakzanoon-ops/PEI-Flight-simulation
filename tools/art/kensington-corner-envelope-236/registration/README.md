# Broadway | existing L-shaped block and virtual ground

This records the actual stock Kensington building selected for a detailed
art pass. [First stock view](190-old-kensington-L-block-1x.png) and
[second stock view](235-old-kensington-L-block-1x.png) are unscaled crops
from the prior neutral Scenery flight. The pale L shape is one existing
mapped model with ten walls and a flat eight-triangle cap. No replacement
building, marker or paving is rendered in either image. The sightline
projection was used only to select the crop.

The building is ordinal 236 of the game's existing q032122 mesh. Its
84 vertices occupy the same span of the same 28,686-vertex position buffer
in all three native original cuts. The renderer observed the same
asset bytes as the deterministic CPU emitter. The separate ground replay
checks the exact stock regular N112 position, UV and element-index bytes
and native transform before deriving a contact chart. It uses the existing
model latitude, elevation and terrain, not present-day property information.

## Why the terrain fit matters

Along the Broadway-facing wall, the old wall toe sits 0.754–0.812 m below
the simulated visible ground. In the middle of that wall the difference is
about 0.783 m. A door sill drawn just above the bottom edge of the detached
shell can therefore disappear into the stock terrain after placement.
That isn't a reason to move the building or to raise the ground.

For the current artwork study, the local contact chart shows how to seat
an illustrative threshold above the virtual floor. The numerical offset
for 12 cm of clearance near the midpoint is about 0.903 m above the old
toe. These are model-to-model measurements, not the height of a real
entrance, a measured landing or an accessibility finding.

[Exact contact chart and source record](CONTACT-ANCHORS.json) ·
[Unscaled crop data and hashes](ORIGINAL-BASELINE-CROPS.json).

`anchors.mjs` replays this check with the repository's pinned dependencies
and the existing Broadway continuation inputs and preserved full native
capture. No capture, player setting, survey data, door, steps or scene
changes are created by this registration. The exact observed form is
kept for the separately authored exterior.
