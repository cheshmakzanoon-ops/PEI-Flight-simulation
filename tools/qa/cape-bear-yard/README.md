# Cape Bear: historical open-ground check

This is a **detached** comparison of four mature synthetic crowns around Cape Bear’s historic lighthouse. It does not enable new scenery or change terrain, shoreline, stock building, flight, canopy textures or materials in the playable map.

![Same in-game Scenery frame with original trees, then without four proposed historical crown and shadow owners](historic-close-before-after.webp)

## Geographic scope

The [2020 provincial inventory](https://gis.princeedwardisland.ca/server/rest/services/Hosted/CLUI2020_OpenData/FeatureServer/0) records field **1780396** as transportation/lighthouse with grass cover and zero mapped canopy height. This is interpreted land-use information, not a boundary for all shrubs. The [province’s inventory methodology](https://www.princeedwardisland.ca/en/news/photos-taken-from-the-air-will-map-entire-island-landscape) explains how aerial photography and other survey inputs support its mapping. No provincial source imagery, GeoJSON or photo pixels are bundled.

The centres of 27 inherited procedural stems fell inside the interpreted parcel. Before opening any of the [1 m digital terrain and surface model inputs](https://datacube.services.geo.ca/pgstac/api/collections/hrdem-lidar/items/PEI-Prince_Edward_Island_2020-1m), the [registered footprint test](prelock.json) identified eight mature-model footprints with enough boundary and structure clearance to investigate. Nineteen other stems were excluded from the study and remain visible. Four of the examined eight also remain: their measured height differences reached approximately 3.85 m, 6.83 m, 4.31 m and 10.97 m. The other four are modeled at **9.99–16.44 m** but their individual study disks have maxima of only **0.047–0.152 m** above ground. The four passing disks have 686 finite per-disk cells, including 18 shared cells. See the [signed source results](source-results.json).

The interpretation and elevation products are both dated 2020, not two epochs. The products can mask or fill small no-return gaps. These are finite grid cells, not independent pulse counts. The older layer and a [July 2025 side photograph](https://commons.wikimedia.org/wiki/File:Cape_Bear_Lighthouse_and_Marconi_Station.jpg) agree that parts of the yard were open. The photograph does not register these four individual trees, and the loaded comparison neither proves nor claims a present-day treeline. Footprint disks are for source screening only, not bounds on the actual rendered branches or shadows.

## Native scope

Two [ordinary moving Chase views](recorded-native-chase.json) changed **1,644** and **4,392** RGB pixels. A [separate close Scenery view](recorded-native-close.json) changed **22,374**, of which 18,932 exceeded two RGB levels. Both original canopy and shadow materials mark only the four exact live receivers. No change occurred outside their native two-color support; alpha, draw counts, submitted triangle counts and restored stock pixels were identical. The result still shows the stock generic building and underfoot color. The canopy silhouettes or their absence are not a modern photographic reconstruction.

Run from the pinned QA-compatible sources with `npm ci` already complete. The test uses the same ordinary compiled simulator at loopback. The dated tower comparison is compiled but **not activated** by this replay:

```sh
YARD=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$YARD" --dated-bearing --test-historic-yard
PEI_CHROME=/path/to/chromium python "$YARD/qa/capture_yard.py" "$YARD" 4760
PEI_CHROME=/path/to/chromium python "$YARD/qa/capture_yard.py" "$YARD" 4761 --close
```

`select.py` consumes the exact official layer query result and the prior signed Cape receiver; `measure.py` consumes the frozen prelock and the remote signed Canada DEMs. Keep raw downloaded sources and frame PNGs out of Git. Derived Canada elevation measurements attribute the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
