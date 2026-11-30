# Broadway west sidewalk | literal continuations

**This is a detached world-model check, not a player change.** The
earlier [weathered comparison](../weathered/) stopped within the middle
of one mapped chord. The full literal way is about 359.61 m and may be
modeled as three separate runs without drawing across the original
roadways. The most recent public API response for way 1285029105,
version 1, matches the dated source’s complete four-node order.

| Original way context | Candidate retained in the stock plan |
| --- | ---: |
| School Street to Pleasant Street | 91.42 m |
| Pleasant Street to Maple Lane | 184.46 m |
| Maple Lane to northern source endpoint | 68.87 m |
| **Total** | **344.74 m** |

The three southern/interior mapped nodes are shared with those named
roadways. No separately mapped crossing way was returned at the four
nodes, and the northern point has no other mapped way. These are source
topology facts, not evidence that there are no real crossings or
accessible ramps. The clipped candidates leave 14.87 m unfilled and
don't invent a crossing or extension at the north end.

The modeled 1.35 m width and 0.125 m plan reserve are assumptions. The
scoped analysis uses exact old emitted road triangles and signed
building outlines, plus original walking, parking and trail data.
Independently checked full rails remain at least 0.700 m clear of other
road triangles and 4.536 m clear of original building outlines in the
modeled plane. Forty top triangles fit the existing virtual regular
N112 floor at the planned 8.2 cm offset; the independent continuous
check stayed within 0.125 mm even in a deliberately rounded-coordinate
diagnostic. That is numerical agreement between model surfaces, not a
survey of current pavement grade, curb or sidewalk dimensions.

- [Source topology and clipped station limits](BROADWAY-PROTECTED-CONTINUATIONS.json)
- [Original simulator terrain fit](BROADWAY-FULL-LITERAL-CPU.json)
- [Independent closed-plan and full-face replay](NETWORK-INDEPENDENT.json)

Next prove the actual three-part path in flight, especially its appearance
at the withheld road joins and its unjoined north end. No new texture,
vehicle/pedestrian behavior or simulation geometry is mounted.

## Replay

Install the project’s locked dependencies. Use Node 24, GDAL's Python
bindings, and an external input folder containing these exact public API
responses as JSON:

- [Way with literal nodes](https://api.openstreetmap.org/api/0.6/way/1285029105/full.json), saved as WAY.json
- [School node](https://api.openstreetmap.org/api/0.6/node/11921082128/ways.json),
  [Pleasant node](https://api.openstreetmap.org/api/0.6/node/11921082129/ways.json),
  [Maple node](https://api.openstreetmap.org/api/0.6/node/11921082130/ways.json),
  [northern node](https://api.openstreetmap.org/api/0.6/node/11921082131/ways.json),
  saved as NODE-&lt;number&gt;.json

```sh
bash tools/art/broadway-west-walk/continuations/replay.sh /path/to/inputs
```

The replay authenticates the exact dated node order and the original
simulator assets, then compares the resulting numeric receipts. Live
server changes can cause an exact replay to hold. No source response
bodies or third-party imagery are redistributed. Way topology and
derived plan facts are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).
The original Canadian map assets retain their existing attribution.

## Detached Three.js assembly

The [three-run constructor](three-runs.ts) turns those pinned intervals
into three distinct open ribbons, with 102, 228, and 66 vertices. It
keeps the exact earlier stock-ground-fit position words and adds source
station in meters as an independent lane. It returns a detached object
and a disposer, never mounts it or edits the existing
ground, roads, sidewalks, or rendering policy. Invalid plan/datum or
interrupted original dry floor yields no object.

The [composite experiment](composite-wear.ts) retains all 396 position
vertices and original gaps in one compatible, non-indexed drawable,
rather than managing three separate draws. Its color recipe uses an
absolute source station, preserves the original weathering field, and
has separate four-meter color end transitions inside the known runs.
There is no added crossing or edge geometry, there are no alpha changes,
and it hasn't been raster-tested at this extent. One expected draw is a
shape/scene design claim, **not** a device performance result.

[Factory check](THREE-RUNS-AUTHOR.json) ·
[Exact merged positions and material-source check](COMPOSITE-AUTHOR.json).

After fetching the same public OSM inputs, replay the real stock CPU
engine fit followed by both factory tests:

```sh
bash tools/art/broadway-west-walk/continuations/replay-model.sh /path/to/inputs
```
