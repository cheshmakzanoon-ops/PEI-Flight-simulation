# Souris low-rise: detached whole-envelope art

This original Three.js r187/TypeScript specimen shows how a broad, low Souris streetscape volume can lose the stock office-like wall rhythm without replacing its original virtual footprint, old flat roof, ground contour or neighboring subjects. An asymmetric display bay, shorter high windows, paired and single windows, matte louvre, and a fielded entry give the two outward visible sides different scale and hierarchy. A restrained sage-gray finish, mineral base, small folded flashing, subtle cast sills and recesses furnish the other returns, including the thin original jog that remains unadorned. There are no externally sourced pictures, photographed glazing, named premises, presumed opening positions, measured cladding or claims about the real current building.

## What is original scene evidence

- Ordinary source feature `q130331/50` (virtual-only identifier), 48 original source vertices at `[3501,3549)`: six old wall quads and four caps. We independently re-emitted the full signed atlas source and recovered the actual archived q position, roof bit and active EBO byte-for-byte; EBO excludes only the existing unrelated Crockett `[6957,7005)` from the full range. The current legacy renderer and every existing owner remain untouched. This subject was not a named, signed-roof, farm, home, neutral, fitted or published facade feature. Study locked with the source present at `8c8dd97`; replay against `0708517fe7e1cede57693c1cd5ec0ae5b7da43fd` independently checked that `src` and `public` did not change in between.
- Four real, archived, unmodified old arms of the Souris Waterfront Pass (1080 × 700) were used for context, not recaptured. The two early observed positions at 523.363 and 534.239 travelled metres show the low cap at right. Reconstruction with the exact old normalized model/P/V, complete q EBO and conservative recorded UI includes 2,206 / 2,519 five-witness projected cells on long side #4, 233 / 225 on adjoining #3. These are coverage indications against old AEB geometry, **not** native selective-wall pixel counts; aircraft, foliage, depth ties or alpha composition can reduce visibility. The 541.108 and 561.143 arms remain recorded context, not retimed evidence.
- On the #3 side the signed original NRN source chord (ordinal 12891) is 14.439m from the side midpoint with outward cosine .902; the complete old source-only generated road surface is at least 6.978m from the old footprint, and the nearest other signed building outline is 14.286m away. The illustrative sheltered approach belongs on #3, while #4 is the larger harbor-side presentation; this does not establish real building use, doorway direction or access. No road, co-owner, real address or surveyed siting is encoded.

## What was authored and bound

Only the original 16 structural triangles (12 walls, 4 roof triangles) were taken as the neutral envelope reference. Relative rigid extraction reconstructs all 48 positions exactly before output quantization; worst additional local Float32 displacement is .755 micrometre. Same original 664.640m² plan, 5.636m relative roof level and six toe intervals. The original cap and underside positions/normals are exactly shared bytes between control and finished assets. The otherwise hidden underside merely closes the detached display and is not a source floor survey. The neutral control shows old catalogue base RGB on the bare outlined shell, **not** the old live atlas shader or a controlled play-frame comparison.

The eleven openings use a real .24m deep solid reveal, not painted opaque windows at the front. Their finishes and sizes vary; the three low-dielectric glazing materials are opaque/backed and nonluminous with directional specular response, no transmission, reflection photo, or extra blending pass. Opposite sides do not repeat the same door/window layout. All authored triangles remain on the original wall support or within a tested local owning wall prism (up to .087m outside). No proposed overhang/roof change, appendage, extra step, or imported floor. Six original procedural pigment, normal and packed roughness/occlusion maps are mip-filtered in local metres. No change to the old scene or renderer and no claimed frame-time saving.

### Virtual doorway grade

The independent regular Standard N112 source replay verifies the complete pad and .24m recess on terrain `27-14`, facet 3119. Across 4 archived real eye positions, F64 and Float32-world replays with 3 μm expanded bounds use the same P/E/UV and one physically covering triangle. The complete exposed pad occupies .13416m², and even the lowest outer top bevel of the **issued GLB geometry** sits at least 97.22mm above that reconstructed grade. Its lowest outer face is at least 27.27mm below grade. This is a virtual **CPU-only source grade** (signed terrain, cover and old generator); no fresh native terrain P/E or real grade survey was enrolled. The studio uses one neutral display plane at approximately this local grade, not an old terrain replica.

## Run only as a detached studio

Serve `dist/` over a trusted loopback/HTTPS origin. `?mode=finish&lens=street` is the full architecture; `?mode=control&lens=street` is the structurally neutral comparator. `front`, `roof`, `entry` and `detail` are fixed alternatives (same controls in both arms). The 1200×760 stage verifies binary GLB SHA and primitive counts before reporting `window.envelopeStudyReady` with mode/lens, true supplied P/V, sample count, dimensions and bounds. The prepared kit has **not** been browser-rendered or visually qualified. A later 1× studio review should judge whether material, shadow and non-grid joinery read naturally at ordinary scale and whether the entrance/eaves appear grounded; even a studio visual pass cannot authorize gameplay mounting.

From this folder with compatible pinned Three r187, Vite and TypeScript dependencies:

```sh
sha256sum -c SOURCE.sha256
sha256sum -c BUILD.sha256
node_modules/.bin/tsc --noEmit
node --no-warnings --experimental-transform-types --test specimen.test.mjs
node_modules/.bin/vite build
```

To regenerate an individual GLB without replacing sealed files:

```sh
OUT=$(mktemp -d)
node --no-warnings --experimental-transform-types export-souris.mjs finish "$OUT/finished.glb" >"$OUT/finished.json"
cmp "$OUT/finished.glb" dist/models/souris-50-envelope.glb
cmp "$OUT/finished.json" dist/models/souris-50-envelope.json
```

`emit-stock.mjs REPO EMPTY_OLD_DIR PRIOR_FRONT PRIOR_HALL PRIOR_INDEPENDENT` additionally requires the four pre-existing private native control/receipt crops, q P/E cache and exact old player files; these served as checks only and no old photo/capture pixels are bundled. `emit-floor-road.mjs REPO EMPTY_OLD_DIR` then writes the exact CPU-derived old floor/road inputs. Node's `--experimental-transform-types` is needed for these instrumented source runs. Re-run `python3 stock-owner.py EMPTY_OLD_DIR` (with NumPy and from this folder) and `node extract.mjs EMPTY_OLD_DIR NEW_RELATIVE_TS` for new proof receipts. The independently rebuilt original inputs and both GLB pairs are recorded in `dry/REPLAY.log`. These are internal private article-study fixtures, not new licensed source packages.
