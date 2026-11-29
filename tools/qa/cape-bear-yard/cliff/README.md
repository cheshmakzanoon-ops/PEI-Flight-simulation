# Cape Bear: why the first cliff patch is on hold

Cape Bear’s historic lighthouse stands near a red-soil bluff, described in
the [federal heritage record](https://www.pc.gc.ca/apps/dfhd/page_hl_eng.aspx?id=14953).
The [2020 one-metre terrain and surface survey](https://datacube.services.geo.ca/pgstac/api/collections/hrdem-lidar/items/PEI-Prince_Edward_Island_2020-1m)
identifies a contiguous **502 m²** south-west-facing dry-ground cohort. Its
surveyed median slope is **0.730 m/m** (36°), while the exact original
rendered triangles in that cohort top out at **0.052 m/m** (3°).
The earlier detached Cape terrain comparison still reaches only **0.211
m/m** there. A redder material alone cannot reproduce this difference.

The first isolated design was intentionally bounded: the 502 cells plus
at most eight metres around them, with all stock water and canopy-shadow
keep-outs left intact. A smooth transition fit removed too little of the
vertical discrepancy: 0.85 m was the planned 90th-percentile error limit,
but the first fit stayed at 3.436 m. This comparison uses author data, not
independent survey validation.

## Could a different blend fix this same envelope?

No, not under the same footprint and slope assumptions. For each target,
the [necessary slope test](../../terrain-transition-bound.ts) intersects the
height intervals allowed by **3,620** unchanged exterior witnesses. A
surface limited to 1.75 m rise per metre of horizontal travel cannot be
higher or lower than a witness by more than 1.75 times the straight-line
game distance. The continuous heightfield within the sampled rectangle
must obey that cap, including the untouched old faces. This is an optimistic
test: it permits each new point to choose its own ideal height independently.
Even so, **72 of 502** points cannot be within 0.85 m of the source. The
optimistic P90 is **1.496 m**. See the [recorded result](transition-result.json) and the locked
[screen](screen-prelock.json), [blend](blend-prelock.json), and
[necessary bound](transition-prelock.json).
A passed test would be necessary, not sufficient; it would not prove
that an entire mesh fits or has valid joins, coverage, and aircraft contact.

A broader, coherent bluff reconstruction requires independent survey
validation and in-game comparison. This change publishes the recorded
geometry result and reusable test only. It ships **no new game terrain,
shoreline, contact profile, source raster or downloaded reference imagery**.
The 2020 product describes a historical surface. Estimated game shore
clearance does not indicate a surveyed waterline or present condition.
Derived survey measurements use the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

From the repository root, run the synthetic cases with:

```sh
node --experimental-strip-types --test test/terrain-transition-bound.test.ts
```

The witness sampling in the recorded result used the 2020 EPSG:3979 COG
grid and the original unmodified signed dry cover, transformed to game
metres before placing the witness and target points. Survey samples were
compared to the exact written planes of the detached R2 Cape replay, not
a screenshot or simplified height lookup. No field samples or raw
witness coordinates are redistributed here.
