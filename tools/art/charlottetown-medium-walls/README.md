# Charlottetown waterfront: medium-distance façade study

This is authoring source and an original-draw record, **not an installed
façade**. The source body is one ordinary footprint in q12000111, row 57.
The drafted cladding, proportions, recessed openings and colors are original
illustrative art, not a surveyed exterior or a claim about building use.

Two real neutral **Charlottetown waterfront · low pass** views independently
verified the original streamed vertex data, material and existing caps.
At those two 1080×640 Flight cameras, the model is 758 m and 578 m away.
Its projected old walls cover a bounding rectangle only 31×20 and 50×32 pixels.
This is not foreground visibility proof, and the original far appearance
makes most sash and glazing bars too small to justify near-view tessellation.

The medium draft retains 91 genuinely backed openings and eight recessed
cornices at the same positions and depths as the full-detail draft. It uses
4,824 authored vertices instead of 12,168 by combining tiny frame surfaces.
The original outer edges and ten roof triangles are unchanged. It proposes
no street, terrain or model changes for neighboring buildings.

[Projected original footprint and source proof](native-source.json) ·
[Authored model packet](candidate-fields.json)

## Reproduce the exact study

With the game's pinned Three.js r187, Node.js and GNU gzip:

```sh
node --experimental-strip-types tools/art/charlottetown-medium-walls/pack.mjs /tmp/charlottetown-57.bin.gz
```

Choose a new output filename. The script verifies the same signed source,
apertures and exact compressed asset; it never mounts the new geometry.
The source seed preserves IEEE signed zeroes as a named string for exact
reproduction. The terrain values are local samples from the existing model,
not a new DEM. Original footprint source: Natural Resources Canada, PEI
Airborne Building Extraction 2020, [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
No third-party imagery, address or personal data is included.
