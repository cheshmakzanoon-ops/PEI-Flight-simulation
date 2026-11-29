# What causes Cape Egmont’s bright shoreline line?

On the original Cape Egmont Coastal Pass, parts of the thin pale line are **sky showing through the coast**, not white surf. The controlled test changed only the existing sky draw's output in two opposed colors. The selected parts of the line followed that draw exactly. Changing only the renderer's empty clear color did nothing, nor did changing the nearby opaque shore curtain. This is diagnosis, **not a scenery repair**. The terrain, water, geometry, departure and aircraft were not modified.

Two advancing ordinary Standard course windows qualified at the original 1080 × 700, DPR1, 4× Chase scale. Each capture preserves the complete sorted GL queue, identical old/off/clear/restore RGBA, exact alpha, existing q0230 building owners, and independently marked unchanged fully opaque terrain/ocean/aircraft. The third original checkpoint is an exit comparison, not the source for a selected crop. See native.json for the exact movements, individual canvas PNG and decoded RGBA hashes and audit. The diagnostic color is intentionally artificial and is not proposed for the game.

The two positive brackets contained **186/186 and 88/88 fully marked original sky pixels**, respectively; the exit had none. Neither original curtain nor clear color contributed to those bracketed pixels. The curtains genuinely draw elsewhere, and their marks stayed within the independent original triangle footprint.

![Two native-scale original/sky A/sky B crop rows; no art applied](original-sky-roles.png)

The left panel in each row is the ordinary scene; only the existing sky shader output switches to magenta or green in the other columns. All panels are direct original 1:1 pixel crops. The published route geometry and optical state are unchanged.

## Why this is not yet safe to fill

Replaying the earlier signed stock trajectory against the exact underlying q4-13 N112 stock P/N/UV/E and typed old curtain shows a physically different failure from a crest slit. The selected center rays pass **below the existing curtain bottom**, not above the crest where taller terrain would naturally join it. When the original N112 ground fragment is outside the positive Cover chart but the finite ocean-plane fragment maps to its positive side, neither qualifies. The signed 2021 vector used by that same original chart contains both mapped wet and dry at the exact intersections; it is not a new survey or tide observation. The main linked 335/336 span has no common conservatively supported original wet or elevated dry fill in the two locked views. A separate early-only visible arc does not authorize filling the later span.

The archived color match and CPU ray tests by themselves did **not** establish sky opacity. The paired original-sky-only native marks do. They do not establish a physically faithful replacement; no alternative geometry, renderer envelope, terrain or contact height was adopted. See causal.json for the preserved source-only result and held remedy.

## Reproduce

Stage the bundled QA-only adaptation against exact Q655 f8249a3e3b00f672dbb62e57affeee57a63b8618 with its installed Three r187 dependencies. Use a new scratch output, never instrument the gameplay checkout. The helper applies the existing exact Course B observer to a new tree, then patches only its local witness and capture script. No product source or asset changed.

    P="$PWD/tools/qa/cape-egmont-stock-course/sky-diagnosis"
    python "$P/prepare.py" /path/to/exact-Q655 /new/stage
    cd /new/stage
    ./app/node_modules/.bin/tsc -p app/tsconfig.json
    node build.mjs
    python qa/serve.py --port 4320
    # In a second terminal from the same stage, with one available renderer session:
    PEI_CHROME=/path/to/installed/chrome-headless-shell python qa/capture.py --port 4320 --out /new/raw

Replay the fresh role-only capture without a browser (Node 24, Python 3, NumPy and Pillow). Rebuild the reference geometry from the stock frame receipt already in the exact Q655 checkout. The geometry emitter reads only this JSON receipt; the tested sky, curtain and clear pixels come from the new raw run.

    Q655=/path/to/exact-Q655
    mkdir -p /new/reference /new/geometry
    cp "$Q655/tools/qa/cape-egmont-stock-course/course-b-actual-native.json" /new/reference/receipt.json
    node --no-warnings --experimental-transform-types "$P/emit.mjs" "$Q655" /new/reference /new/geometry
    python "$P/verify-live.py" /new/raw /new/geometry

The separate older CPU ray-and-color analysis needs the archival PNGs from the exact prior run (not bundled here). The compact public records identify their hashes and the independently compared geometry. To repeat that historical comparison when the archival PNGs are available:

    mkdir -p /new/cpu
    python "$P/score.py" "$Q655" /original/course-b/native /new/geometry /new/cpu
    python "$P/floor.py" /new/geometry /new/cpu
    python "$P/vector.py" "$Q655" /new/cpu /new/geometry/GEOMETRY.json /original/verified-statcan.geojson

The older renderer kept no direct sky role at those exact historical physical positions. The fresh role run uses the first actual new paints within the same predeclared moving windows; nothing is aligned or retimed to improve counts. RGB endpoints are not linearly decoded as hardware per-sample IDs. The source vector is optional for reproducing the separate mapped-source caution, matches the repository's already pinned coastline polygon, and is not included here.
