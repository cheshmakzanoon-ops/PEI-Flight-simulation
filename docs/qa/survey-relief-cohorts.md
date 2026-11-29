# Where the existing survey meshes can make a visible difference

The optional [16 m inland relief](adaptive-relief.md) changes actual terrain
triangles when admitted. The island-wide masks say where it *may* refine,
but do not say where the old and new shapes differ enough to justify
a low-altitude visual review. This census compares every bundled member
before choosing the next flight comparisons; it changes no release terrain.

It rebuilt the same Three.js N112 replacement on the same Float32 lattice
for **199 authenticated members**, skipping the existing live sidewalk
veto before evaluation. Of 52,975 signed parent cells, 51,416 dry centres
survived. **9,350** of those centres changed by at least **0.8 m**. Four-way
joining by sign inside each tile found **493** groups with at least four
such centres. Nominal area is the area of the underlying coarse parent
rectangles, not a measurement of continuously modified terrain.

| Longitude band (not a county) | Groups | Largest group's centre (longitude, latitude) | Parent cells | Centre change, p90 |
| --- | ---: | --- | ---: | ---: |
| West, at or west of 63.8° W | 7 | −63.9025042, 46.6472869 | 8 | 1.81 m higher |
| Central, east of 63.8° W through 63.15° W | 326 | −63.5755548, 46.5080344 | 24 | 2.62 m higher |
| East, east of 63.15° W | 160 | −62.8978700, 46.3801491 | 16 | 1.41 m higher |

The geographic imbalance above is in **currently eligible preview data**, not
in how rugged the real western landscape is or what fraction of each region
is finished. A [matched Western Prince flight test](../../tools/qa/western-survey-optics/)
later isolated the strongest western group and did not find a clearly
visible upgrade. The central cell number is not a render count, and the
rows establish neither source accuracy nor aircraft clearance. Some airport, route, survey and foreground owners
can still supersede a prospect. Water, survey compatibility, native pixels,
obstacles, physics synchrony and activation must each be checked separately.

## Reproduce

```sh
node --experimental-strip-types tools/qa/survey-relief-cohorts.mjs /tmp/pei-relief-cohorts.json
cmp docs/qa/survey-relief-cohorts.json /tmp/pei-relief-cohorts.json
```

The scorer verifies each archive and size before reading a seed, then uses
the actual `adaptiveGround` builder. It compares the child centre emitted
into the new Float32 mesh to the old plane through the corresponding native
Float32 lattice, at the exact same projected X/Z. Groups are never joined
across tile ownership seams on this pass. The [result](survey-relief-cohorts.json)
retains cell words for the top matches so a browser test can mark the same
cohort instead of counting unrelated terrain.

Survey provenance and licensing are unchanged. Contains information
licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
