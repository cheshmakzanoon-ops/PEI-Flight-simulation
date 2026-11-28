# Holman Centre exterior asset

This workbench contains an original full exterior for the former Holman
Department Store at 250 Water Street, Summerside. It is **not installed in
the playable map**. Stock buildings, shoreline, roads, aircraft contact, and
the earlier railway station and wharf replacements are unchanged.

![Four in-engine views of the unfinished Holman Centre exterior](../../tools/art/holman-centre-exterior/proof/native-four-view-combined.webp)

## What informed the model

- The [Holman Centre operator](https://holmancentre.com/), [PEI building
  record](https://www.princeedwardisland.ca/en/building/holman-centre) and
  [Canadian Register entry](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=10088)
  identify the site and distinguish the historic department store from the
  later redevelopment.
- The signed [NRCan building outline](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6)
  `q032001/132` has 98.3% of its area inside the provincial historic
  roofprint FID 56032. GeoLinc and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
  corroborated the plan; no coordinate paths from those services ship here. A [July 2025 aerial](https://commons.wikimedia.org/wiki/File:Summerside,_Prince_Edward_Island,_Canada.jpg)
  and a [separately dated October 2025 aerial](https://commons.wikimedia.org/wiki/File:Summerside,_Prince_Edward_Island.jpg)
  by Quintin Soloviev corroborate the red upper
  masonry, pale lower frontage, and inserted dark glazing. They are
  references only: no photographed pixels, scanned drawings, or exact
  window-spacing claims are included.
- Natural Resources Canada [High Resolution Digital Elevation Model](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995)
  (2020 PEI, 1 m, [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada)) informed relative
  height families. An independent check reserved 359 actual elevation
  samples that were not used to fit the geometry. The main roof's
  90th-percentile absolute error was **0.34 m**; the east flat control was
  **0.27 m**. Those checks are historical and regional. They do not certify
  every eave, the west wing, the newer roof details, or the current grade.

The four joined sections have 5,054 triangles in seven material batches and
7,581 consistently paired Float32 edges. The meshes use authored brick,
stone and glazing materials. In four fixed WebGL2 views the detail modes
changed only their visible target materials, with exact image restoration.
The [render receipt](../../tools/art/holman-centre-exterior/proof/native-studio-receipt.json)
records the tested renderer and source versions rather than a performance
claim.

## Remaining integration work

The current simulator ground is dry around the site, but its south side
sits about 0.51 m above the 2020 bare-earth check in the median. The west
ground also fails the original tolerance. The app does not shift or flatten
the terrain to fit this exterior. The west roof is provisional, exact modern
window bays remain approximate, and the flight map keeps the original stock
draw while the site is being qualified.

## Open the workbench

After `npm ci`, from the repository root:

```sh
npm exec vite -- tools/art/holman-centre-exterior
node --experimental-strip-types --test tools/art/holman-centre-exterior/holman-detached-portable.test.mjs
```

Choose one of the four viewpoints and switch between plain materials,
the authored finish, and the detailed masonry and glass. This workbench
does not appear in the game's dispatch menu.

### Ground-only placement is not sufficient

The independent 66-point check was repeated against the exact dated
[NRCan bare-earth source](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995).
Then the allowable terrain correction was given a deliberately optimistic
test: every unprotected point could match the survey exactly, while
the existing roads, sidewalks, parking and adjacent buildings kept
their authored support.

| Area | Best possible 90th-percentile height error |
| --- | ---: |
| West | 0.465 m |
| South | 0.611 m |
| All 66 points | 0.554 m |

All three exceed the original **0.45 m** limit. Sixteen of the eighteen
south check points are protected, and the best possible south median
error is still **0.508 m**, beyond the **0.22 m** limit. Shifting the
building or changing only the unprotected ground would not qualify it.
Keeping the source-supported model fixed would require a separately
qualified fit with the existing street surfaces. Holman remains off
the playable map.

The [numerical bound](holman-centre-ground-bound.json) and
[reserved fixture](../../tools/qa/data/holman-ground/reserved-controls.json)
do not fit a grade. Run `node tools/qa/holman-ground-bound.mjs` to
recheck the lower bound.

### Which ground surfaces would need to move?

The same 66 independent survey controls also put a useful limit on the
next attempt. Treat the full 1 m coverage cell as protected wherever
it touches an existing road, parking, sidewalk or neighbouring building.
At an overlap, **every** owner must agree to the same local change; the
smallest movement limit applies. We tested all 16 class combinations.

**Road and parking are the unique smallest combination not ruled out.**
Parking alone still fails at the west edge. Roads alone still fail on the
south edge, where the protected cells are parking, not road. Letting the
sidewalk or neighbouring buildings move instead does not resolve either
failure.

With one equal limit on all cells that are allowed to move, the optimistic
lower bound is **15.1 cm west** and **28.8 cm south**. The south limit
does not drop even if unprotected ground can move freely. This is a
necessary bound on the permitted magnitude at some cells, not a proposed
translation of the building or a slope measurement. The calculations
minimize the absolute 90th percentile and the absolute signed median
separately and ignore grade continuity.

A next grade fitting step should keep the Holman exterior, neighbours,
sidewalk and ground outside the work area fixed, and re-seat only specific
west road and south parking surfaces **if** their dated source and
transitions support it. Reserve new independent controls for any fitted
model and verify slope, entry, curb and existing pavement joins in normal
flight. No ground geometry or scene was changed by this check; the exterior
is still on hold.

[Exact co-owner bound](holman-centre-coupled-bound.json) ·
`node tools/qa/holman-ground-coowners.mjs` ·
`node --experimental-strip-types --test test/holman-ground-coowners.test.ts`

The follow-up [coupled ground replay](../../tools/geodata/holman-coupled-replay/)
reproduced the stock terrain and tested a narrow, source-based correction.
The west still fails: under the tested slope limit even the best possible
height adjustments within that footprint cannot pass. Check the western
road and adjoining parking meshes as actually submitted before expanding
the trial. Holman is still unmounted.

The [ordinary-flight road and parking replay](../../tools/geodata/holman-native-receivers/)
now identifies those original draw owners. The western road strip sits
0.201–0.790 m above stock terrain; the southern parking follows its 17–40 mm
cap. The existing bare-earth error cannot simply be applied to both. This
qualifies the old geometry, not a corrected grade or public placement.
