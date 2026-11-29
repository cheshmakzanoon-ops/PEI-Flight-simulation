# Cape Bear: historical open-ground check

This is a **detached** comparison of four mature synthetic crowns around Cape Bear’s historic lighthouse. It does not enable new scenery or change terrain, shoreline, stock building, flight, canopy textures or materials in the playable map.

![Same in-game Scenery frame with original trees, then without four proposed historical crown and shadow owners](historic-close-before-after.webp)

## Geographic scope

The [2020 provincial inventory](https://gis.princeedwardisland.ca/server/rest/services/Hosted/CLUI2020_OpenData/FeatureServer/0) records field **1780396** as transportation/lighthouse with grass cover and zero mapped canopy height. This is interpreted land-use information, not a boundary for all shrubs. The [province’s inventory methodology](https://www.princeedwardisland.ca/en/news/photos-taken-from-the-air-will-map-entire-island-landscape) explains how aerial photography and other survey inputs support its mapping. No provincial source imagery, GeoJSON or photo pixels are bundled.

The centres of 27 inherited procedural stems fell inside the interpreted parcel. Before opening any of the [1 m digital terrain and surface model inputs](https://datacube.services.geo.ca/pgstac/api/collections/hrdem-lidar/items/PEI-Prince_Edward_Island_2020-1m), the [registered footprint test](prelock.json) identified eight mature-model footprints with enough boundary and structure clearance to investigate. Nineteen other stems were excluded from the study and remain visible. Four of the examined eight also remain: their measured height differences reached approximately 3.85 m, 6.83 m, 4.31 m and 10.97 m. The other four are modeled at **9.99–16.44 m** but their individual study disks have maxima of only **0.047–0.152 m** above ground. The four passing disks have 686 finite per-disk cells, including 18 shared cells. See the [signed source results](source-results.json).

The interpretation and elevation products are both dated 2020, not two epochs. The products can mask or fill small no-return gaps. These are finite grid cells, not independent pulse counts. The older layer and a [July 2025 side photograph](https://commons.wikimedia.org/wiki/File:Cape_Bear_Lighthouse_and_Marconi_Station.jpg) agree that parts of the yard were open. The photograph does not register these four individual trees, and the loaded comparison neither proves nor claims a present-day treeline. Footprint disks are for source screening only, not bounds on the actual rendered branches or shadows.

## Native scope

Two [ordinary moving Chase views](recorded-native-chase.json) changed **1,644** and **4,392** RGB pixels. A [separate close Scenery view](recorded-native-close.json) changed **22,374**, of which 18,932 exceeded two RGB levels. Both original canopy and shadow materials mark only the four exact live receivers. No change occurred outside their native two-color support; alpha, draw counts, submitted triangle counts and restored stock pixels were identical. The result still shows the stock generic building and underfoot color. The canopy silhouettes or their absence are not a modern photographic reconstruction.

Run from the [recorded pre-Kings source revision](https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation/tree/c3d03fcf3903b9fe42ac354f10601d9155508546) with `npm ci` already complete. The [detached-worktree instructions](../cape-bear-compound/#reproduce-the-recorded-runs) leave the playable checkout unchanged. The test uses the same ordinary compiled simulator at loopback. The dated tower comparison is compiled but **not activated** by this replay:

```sh
YARD=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$YARD" --dated-bearing --test-historic-yard
PEI_CHROME=/path/to/chromium python "$YARD/qa/capture_yard.py" "$YARD" 4760
PEI_CHROME=/path/to/chromium python "$YARD/qa/capture_yard.py" "$YARD" 4761 --close
```

`select.py` consumes the exact official layer query result and the prior signed Cape receiver; `measure.py` consumes the frozen prelock and the remote signed Canada DEMs. Keep raw downloaded sources and frame PNGs out of Git. Derived Canada elevation measurements attribute the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

## Coexistence with the dated lighthouse and graded shoreline

The [separate compound close replay](recorded-compound-yard-close.json) retains the corrected quarter-turn tower, the little lower seal and the same detached Cape terrain. It first withholds the four affected **replacement** shadow owners and then skips the same four seated crowns. Other existing foliage remains. The paired screenshot is from that native test, not a retouched landscape.

![Same in-engine Scenery frame and correctly oriented white tower before and after the four-root test](compound-yard-before-after.webp)

The [packed caster receipt](exact-packed-caster-complement.json) checks all four intervals against the unchanged original vertex and index streams. The selected block totals **374 triangles**, while the 109 other ordered caster batches keep their original indices and all vertices. No new shadow draw is added. At the observed frame, the replacement shade change affected 14,934 RGB pixels and the crown change affected 9,392; the combined difference was 24,003 pixels. The native tracker measured zero RGB outside each corresponding color witness and zero at 9,528 independently marked stable fully wet or curtain pixels. Intermediate witness masks are reproducible with the full-frame capture flag; only the recorded score and visible comparison are archived here. Alpha and the stock return were exact. The three rendered arms had the same 202 draws; the cleared comparator had 308,018 rather than 308,392 submitted triangles. This is not a measured FPS or physical collision result.

The tower geometry, frame and draw identity are held, but mixed silhouette pixels can change slightly where the altered shade appears behind them. The stock coast color, nearby tree shapes and absent small structures are still approximate. This combination is confined to an independently prepared visual replay, not a changed player map or a survey of today’s site.

```sh
COMPOUND=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$COMPOUND" --dated-bearing --compose-historic-yard
PEI_CHROME=/path/to/chromium python "$COMPOUND/qa/capture_compound_yard.py" "$COMPOUND" 4762 --base-look --all-frames
```

The [grass material comparison](turf/) keeps this same graded scene but tests two original, geographically bounded matte treatments without adding any geometry. It remains a detached study.
