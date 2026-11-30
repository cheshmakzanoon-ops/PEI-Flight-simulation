# Provincial façade capacity | offline index

**Capacity research, not a list of approved building changes.** This
serializes the [original shape census](../) for repeatable planning and
selects where future original-scene checks may be worth running. No player
module reads the index. It does not contain real addresses, coordinates,
materials, occupied uses, windows, or deployable art. Entries can be
joined to the original public building atlas by tile and row ordinal.

The file is source-bound to the original CPU emitter and packed building
atlas. It carries source chunk fingerprints and **40,859 whole-feature
shell ranges** in 288 source tiles, including roofs in those ranges,
with **205,238 eligible paired side quads** counted separately. The
triangle addresses for those quads are not packed. Class 1/2/3 describes
generic envelope proportions, not actual house, shop, or institution
use. The count of underlying atlas rows remains 85,866.

The six initially reserved source tiles and 928 detailed home rows
were excluded by the original study. **That is not a complete list of
protected scene owners.** This result includes, for example, Souris Town
Hall q130331/72, the existing McLean q130331/170, and Montague's q103301/232.
These known counterexamples must not become generic material subjects.
No live takeover should read this file, even if all index bytes validate.
Native ownership, an exhaustive locally pinned protected roster, and a
separate whole-scene check are required before any trial on a route.

## Where to look next

[Static route summaries](ROUTE-COHORTS.json) count source shell centers
within ±175 m of genuine departure bearings, from 50 to 780 m along the
intended straight line. The top raw capacity counts were Tignish 17
(Prince), Charlottetown northern rooftops 66 (Queens), and Souris
waterfront 29 (Kings). These are geographically named route labels.
The original capacity numbers defined west/central/east as simple
easting bands, not administrative county boundaries. Souris includes
the protected examples above; the count is not a viable candidate list.
This is not a forecast of actual flight positions or visible pixels.

## Format and replay

PWF1 is little-endian: magic, version and tile count, original atlas
SHA-256, then each tile's fixed 12-byte ID, chunk SHA, emitted vertex
count, row count and 12-byte row records. Each row carries an ordinal,
shape, paired-wall count, and whole-shell vertex start and end. It
rejects partial, duplicated, over-running or mismatched inputs.
The exact parser also pins the whole wire SHA before decoding it.

- [Exact bounded index metadata](INDEX.json)
- [Independent re-emission, route and over-inclusion audit](INDEPENDENT.json)

With the project’s locked Node dependencies, run the parser tests:

```sh
node --experimental-strip-types --test tools/geodata/ordinary-facade-capacity/index/read-index.test.mjs
```

To regenerate, extract the [original pre-preview source](https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation/tree/cf5b8a72933af1547274fe397ae2d5c049af713c)
into a separate checkout with its locked dependencies. Use that path as
the first argument to index.mjs and supply fresh JSON and binary output
paths as the next two arguments. The exact older source digest and atlas
are checked before any output; current player source is not substituted.
The route-ranking script takes the same pinned checkout and one fresh JSON
output path; it reads the pinned archive in this folder. All scripts only
write analysis artifacts and do not start a browser or mount scenery.

The original geographic source remains Natural Resources Canada’s
[Automatically Extracted Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6),
under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
