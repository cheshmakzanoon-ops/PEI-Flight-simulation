# North Souris: fitted windows held by the existing distance limit

Four existing generic building shells northwest of the Souris waterfront
were screened for a different wall finish. It would use their original
widths and eaves to fit illustrative windows, instead of letting repeated
generic window artwork run into wall ends. It would not change the
buildings' shapes, roofs, positions, contact or shadows. These were not
measurements of real windows or modern building renovations.

The [fixed analysis](PROSPECTIVE.md) required at least two of those same
old walls to be independently visible and in range in both ordinary
Chase windows. The stock close-wall shader has a hard 255 m cutoff.
After accounting for every ordinary flight step and camera interpolation
from departure through the end of the first required interval, three
walls were **at least** 310.84, 323.01 and 342.78 m away. Only the
fourth could qualify, and that does not establish actual visibility.

The [range calculation](range-veto.json) matches all three archived stock
flight states exactly, then uses conservative lower bounds from their
flight path to the original wall triangles. The [source-only aperture
fit](source-aperture-fit.json) checks architectural margins, not rendered
colour. No new comparison was rendered, no camera or distance was
changed after this result, and **nothing was installed in the game**.
The separate [waterfront roof study](../souris-waterfront-roof/) remains
unchanged. Building source attribution remains the
[CanElevation automatically extracted footprint atlas](../../WORLD.md).

## Replay

From the project root with Node 24:

```sh
D=docs/qa/souris-north-wall-range
node --experimental-strip-types tools/qa/souris-north-wall-range/replay.mjs \
  . docs/qa/souris-waterfront-roof/native.json "$D/stock-faces.json" "$D/PROSPECTIVE.md" \
  > /tmp/pei-souris-wall-range.json
cmp /tmp/pei-souris-wall-range.json "$D/range-veto.json"
```

The exact source files and inputs are listed in the receipt. If the flight,
camera, or optics code has changed, use the source from commit
`e4e94bc1fdc2a35c326ee2066676905e024252bd` for the first argument,
and keep the original evidence inputs from this directory.
