# Grounding mapped roadside detail

These detached studies address two different reasons for placeholder streets.
Neither adds scenery or a departure to the current player. Both preserve
the existing road, terrain, flight and other authored overlays in the game.

## Kensington: a separately mapped sidewalk

The dated OpenStreetMap source gives a sidewalk **line** west of the
northbound Broadway corridor. The detached geometry uses 162.999 m of the
literal original line and no new offset, mirrored path, or assumed curb. It
is already physically separate from the road in the modeled map. The
[continuous clearance check](kensington/ORDERED-TRACE.json) compares the
whole line against original road, building, walking, parking, and trail
stand-ins. This is an original atlas check, not a current municipal survey.

Original near N112 ground is dry in this source area. Three assumed widths
can be fit with the existing facet-split sidewalk generator, keeping its top
8.2 cm above the original **modeled** floor. All three stayed within 2 µm of
that modeled offset in the fixed CPU samples. This says nothing about
real-world absolute height or material. Width, curb, substrate, and grade
are **not** in the source tags. The stand-in profile measures 1.35 m only in
the art model. The present aircraft projection ground-only screen did
not support paired first views, and no native appearance or scene check is
implied. The east-side tag alone is not geometry.

Run `bash tools/geodata/roadside-assembly-study/replay-kensington.sh` from the
player root with Node 24 and its locked dependencies. The independent
[fit receipt](kensington/FIT.json) is byte-reproducible. It reads original
assets locally and does not run a browser.

## Charlottetown: ground the road before attaching a sidewalk

A mapped sidewalk-side tag on part of Belvedere Avenue leaves an [184 m
source-only planning interval](belvedere/BELVEDERE-CLOSED-PLANNING.json)
clear of already emitted sidewalk and building footprints. But the
[original road edge](belvedere/BELVEDERE-SOURCE-GROUND.json) stands 0.221 to
0.622 m above the modeled nearby ground in 47 source samples. A walkway
simply extruded from that edge would hang above the terrain.

The [contact replay](belvedere/BELVEDERE-SEAT-F32.json) found that the
existing terrain-seating algorithm can follow that same local regular
ground on eight checked original road quads. The modeled pavement surface
height and raster precision approximation matched the existing terrain
reference to better than 0.025 mm at the 400 CPU samples; that is numerical
agreement between game models, not a height survey. End transitions,
neighboring road geometry, verified sidewalk geometry, and actual flight
visibility remain unqualified. Neither side nor curb is inferred from the
look of a different street.

## Data notices

The standalone Kensington geometry files contain derived data ©
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under
the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/),
from the [Geofabrik 2026-11-01 PEI extract](https://download.geofabrik.de/north-america/canada/prince-edward-island/prince-edward-island-261101.osm.pbf).
The original terrain, buildings and roads are separately sourced under the
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
No external photo pixels, private address data, or traffic data are used.
