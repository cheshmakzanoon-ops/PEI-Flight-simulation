# Westerly Prince woodland edge · detached studio

This is an original Three.js art comparison at two saved game cameras.
It does not install any artwork in the playable simulator. The neutral
control is an original, simplified geometric illustration, **not** a
native snapshot of the stock simulator. The two frames do not validate
real tree positions, species, ground clearance, or game performance.

The local grade retains 264 actual source terrain triangles. The studio
reconstructs 1,247 of the game's pre-existing virtual tree slots, and
re-models only 191 source-compatible crowns inside a preselected dry
woodland footprint. Their approximate stand heights come from the
existing provincial inventory; placement, species-like shapes, bark
and the forest floor are interpreted. The other 1,056 studio trees
remain identical in all three views. No external imagery is rendered
or copied into this workbench. A [separate stock-only native check](../../qa/west-ordinary-crown-owner/)
found all 191 underlying virtual rows in the real ordinary crown draw at
both fixed checkpoints, with 25 other original regular rows in the focus.
That ties the authored study to actual underlying inputs, not to
per-tree visible ownership or to an approved in-game replacement.

### Visual finding

The original solid geometry gives conifer silhouettes more character
than the studio proxy. At the closer fixed view individual crowns and
whorls read more clearly. The more distant silhouette mostly reads as
a darker texture. Rigid spacing, bare stems and a subdued floor still
make the scene look illustrative. This is not the requested final
scenery quality and did not pass a live game or individual optical
owner gate.

![Unscaled synthetic reference, new crowns, and detached floor at the nearer fixed sense of scale](evidence/650-unscaled.png)

At both cameras, the studio's reference and repeat restored exact RGBA.
In the detached model the reference submitted 75,110 triangles, the two
new arms 211,162, with two draws in each. This is selected study anatomy,
not a frame-rate prediction, a province cost, or a change in the game.

### V2: irregular boughs, separately tested ground

V2 preserves the same roots, grade, cameras and control render. Larger
asymmetrical broadleaf masses and variable conifer whorls reduce the
repeated rows in the nearer view. The farther result is mostly a texture
change. The added ochre floor reads as a patch and remains rejected, not a
new scenic reference. Neither version earns a live or photoreal claim.

![Unscaled V1 and V2 crown-only views in the same recorded game camera](evidence/v2/650-crown-only.png)

Both current render arms submit 202,650 triangles instead of 211,162,
a reduction of 8,512 in the detached comparison, with the same two
draws. The two common proxy reference renders match V1 byte-for-byte.
See the [independent visual observations](evidence/v2/OBSERVATION.md),
[technical prelock](V2-PRELOCK.md) and [raw-image checksums](evidence/v2/native-receipt.json).

### V3: use the inventory to place the living crown

The [detached V3 test](v3-held/OUTCOME.md) used the actual 2020 stand
crown-base estimates without moving the roots or increasing triangles.
It raised lower conifer tiers visibly in the nearer view, but exposed
thin stems and did not make the woodland more convincing. V2 remains
the normal workbench selection; no version is mounted in the simulator.

### Reopen the study

Install the locked dependencies at the repository root with `npm ci`.
From this folder, run `npm test` and `npm run build -- --base=./`. Open only a trusted
local HTTP server pointing to the resulting `dist` folder. The fixed
frame selectors and three appearance controls are inside the page.
The authored scene has no online inputs.

The immutable source-window records and reconciliation are in
[`PRELOCK.md`](PRELOCK.md) and [`RENDER-PRELOCK.md`](RENDER-PRELOCK.md).
The separately archived [native receipt](evidence/native-receipt.json)
and [unscaled-crop comparison](evidence/review-plates.json) describe the
recorded software-WebGL run. The physical source intake can also be
replayed with `source.mts` using the native Western Prince archives; it
does not need to be rerun to view this original studio.

Contains information derived from the [PEI Enhanced Forest Inventory](https://data-princeedwardisland-peigov.hub.arcgis.com/datasets/8a7638bdc09648358e0b6fd14be6117a),
under the [Open Government Licence – Prince Edward Island](https://www.princeedwardisland.ca/en/information/finance/open-government-licence-prince-edward-island),
from ESA WorldCover 2021 ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)),
and from the NRCan elevation data under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
See the [world data credits](../../../docs/WORLD.md) for the inputs to
the existing simulator. No source photography is included.
