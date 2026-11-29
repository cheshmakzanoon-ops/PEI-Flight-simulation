# Historical coastal materials across the PEI atlas

The simulator's coast is continuous, but a single reddish material is
not suitable for every bluff, sand spit, marsh or exposed sediment.
This study inventories a historical regional source against the
current simulator's approximate shoreline. It changes no colour,
terrain, contact, boundary or water in the playable map.

The [guarded screen](prelock.json) compares the exact original
NRCan CanCoast Coastal Materials 2.0 record against the game's signed dry
mask and PEI terrain. It starts with **59,230** clipped source segments
in the full atlas rectangle (which includes mainland geography).
Segments are divided into at most 20 m pieces. A piece is retained only
when its centre lies within 28 m of the stock shore, both locations
55 m along its cross-shore normals have opposite signs beyond 9 m,
the dry-side sample has positive PEI terrain, and the wet side has no
PEI terrain. Neighboring same-class endpoints join only within 1.2 m.
These guards are a model-agreement screen, not a new coastline.

The [registered result](alignment.json) has **98,846** retained pieces
forming **1,058** candidate reaches at least 300 game metres long,
including **157** assigned the source's broad **sedimentary rocks**
class. Sand/gravel and the finer or coarser sediment classes remain
separate. Historical line lengths are nominal and may repeat
channels or overlapping features. They are not a unique shoreline
length, the area of game material, a present-day geology claim,
or proof that sandstone is exposed at every retained point.

Next choose a signed reach for a native low pass and check whether
the exact returned terrain and dry-side slope expose a representative
surface. Preserve protected roofs, roads, foliage, shadows, deep
water, flight contact and any earlier shoreline overlay. In particular
do not recolor sand/dunes or extrapolate a line to the terrain inland.
A new material still requires a separately dated reference and
matched in-game captures.

## Reproduce

The same archived NRCan ZIP as the [three-headland intake](../../tools/geodata/cancoast-headlands/)
is authenticated by range headers, SHX counts, the original SHP CRC,
and whole hashes for the material attributes and reference metadata.
The operating system needs Bash, curl and Python 3; the scorer uses
Node with TypeScript stripping as in other QA tools. The source extraction
streams about 185 MB of one component and does not retain the full ZIP.

```sh
W=$(mktemp -d)
bash tools/geodata/cancoast-headlands/prepare-source.sh "$W/source" --province
node --experimental-strip-types tools/geodata/cancoast-headlands/align-coastal-register.mjs \
  . data/cancoast-atlas-screen/prelock.json "$W/source/private-pei-atlas-segments.json" "$W/check.json"
cmp "$W/check.json" data/cancoast-atlas-screen/alignment.json
```

Natural Resources Canada, [CanCoast Coastal Materials 2.0](https://open.canada.ca/data/en/dataset/73714ed4-a795-a7ae-7e93-36100ce7c242).
The catalogue gives historical coverage of 2010–2011; the study
doesn't assign that exact acquisition date to a particular segment.
Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
No raw source shapes or basemap imagery are included here.

### Chepstow geometry decision

Following a separately controlled model course from **Souris waterfront**,
a 316 m existing game curtain at Chepstow projected clearly in the stock
camera model. That does not make it an authentic exposed rock surface.
On the same frozen footprint the 2020 Canadian survey found 70 eligible
bare-earth square metres, with the largest component at **69 m² over
21.5 m of shore**, below the required **800 m² and 135 m**.
The [dated source receipt](chepstow-geometry-hold.json) therefore holds
that candidate out of the game. This is not a conclusion about all cliffs
at Chepstow. The separate active Souris water correction shares this mesh
and is protected in both its original and updated forms.

The [alongshore profile helper](../../tools/geodata/cancoast-headlands/alongshore-profile-cells.ts)
supports future sources with connected, monotonically registered
transects. It cannot reinstate the Chepstow result. It requires actual
land support and comparable neighboring profiles and never sums
disconnected scraps as one continuous wall. No external image or raw
point coordinates are bundled.
