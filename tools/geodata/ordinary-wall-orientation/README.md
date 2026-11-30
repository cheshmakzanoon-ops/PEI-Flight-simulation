# Streetside plane orientation, not mapped entrances

This offline pass finds a conservative **modeled** street-facing wall
direction from two existing open geometry sources. It does not identify real
doors, windows, retail spaces, users, or addresses, and does not supply
runtime scenery. Multiple roads, inconclusive frontage, bridge decks, narrow
turns, unusually deep gaps, and blocked central frontage are left without a
direction. The 928 existing detailed house footprints are excluded.

The two probes at 30% and 70% of the facade need the same original pavement
line or directly adjoining aligned chords of that exact road ordinal. The
closed geometric corridor between probes, after the 0.65 m wall-toe reserve,
must be unobstructed by other modeled building footprints, including
tangencies. Nearby competing planes and different roads too close in score
are excluded. Geometry uses the existing world projection; its millimetre
rounding only stabilizes the calculation, not the accuracy of the source.
This does not find driveway, curb, terrain, sidewalk, tree, roof or native
renderer visibility, nor does it resolve the identity of any real property.

Independent replay gives 33,835 estimates on 287 original building tiles:
11,612 western, 17,872 central, and 4,351 eastern using descriptive
longitude-based thirds, **not** county divisions. The 85,866 source building
rows and 19,465 original source road records are authenticated before use.
Additional real per-plane eligibility, coverage, and named building exclusions
would be required before any rendering. Counts are not that eligibility.

From the player root with Node 24:
```sh
node --no-warnings --experimental-transform-types --test tools/geodata/ordinary-wall-orientation/frontage-wide.test.mjs
node --no-warnings --experimental-transform-types tools/geodata/ordinary-wall-orientation/census-wide.mjs "$PWD" /tmp/frontage-orientation-replay.json
cmp tools/geodata/ordinary-wall-orientation/FRONTAGE-CLOSED-CORRIDOR.json /tmp/frontage-orientation-replay.json
```

**Sources.** Derived geometry from Natural Resources Canada’s [Automatically
Extracted Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6),
PEI 2020, and Statistics Canada’s [National Road Network, PEI, 22_1](https://geo.statcan.gc.ca/nrn_rrn/pe/nrn_rrn_pe_GPKG.zip).
Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
No third-party imagery is included.
