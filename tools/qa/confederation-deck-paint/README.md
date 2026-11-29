# Confederation Bridge: ordinary and close native comparison

The [release view and primary sources](../../../docs/qa/confederation-deck-paint.md) separate two ordinary, unclipped Borden Chase-camera frames from two clearly labeled fixed inspection poses. The original deck and every other bridge mesh/instance buffer are retained. The old dash is a dormant fallback owner, so restoration is verifiable rather than a separately reauthored “before” image.

The source-local hook first renders the actual shipping scene with no dash submitted. In paired passes it retains the sorted queue, substitutes the original unchanged asphalt for the legacy comparison, marks old dashes or the new shader's actual surviving centre/edge fragments, and explicitly suppresses the stale dash only on the candidate. Marker and source material are selected **after** Three sorts the scene. It restores the real camera, source callback and fallback visibility. Positive centre and shoulder evidence, the union exterior, actual work, queue hashes and source RGBA are checked by `score.py`.

For a native replay, create a scratch `app/` with the game source, locked dependencies and Vite/TypeScript configuration, including access to `public/`, `tools/` and `data/`. Copy `capture.py`, `snippet.txt` and `serve.py` into a sibling `qa/`. In the scratch `app/src/main.ts` only, add:

```ts
import {addBridgeAsphalt as QAstockAsphalt} from './render/bridge-asphalt.ts';
import {bridgeAt as QAat,BRIDGE_LENGTH as QAlen} from './sim/confederation.ts';
```

Insert `snippet.txt` inside a new `if(diagnostic){ … }` immediately before `if(diagnostic&&capeLightPreview)`. Leave bridge registration and all regular physics/camera setup alone. Vite-build this copy into sibling `build/` with `copyPublicDir:false`. Then use Python with Playwright, NumPy and Pillow:

```sh
export PEI_CHROME=/path/to/chromium
python qa/capture.py "$WORK" --port 4760
python "$REPO/tools/qa/confederation-deck-paint/score.py" "$WORK/native" --out "$WORK/evidence.json" --plate "$WORK/paired.webp"
```

The [native receipt](native-receipt.json) and [scores](evidence.json) are snapshots for one renderer; exact image hashes may vary across systems. Large uncompressed captures are not distributed. The ordinary aircraft travelled 67.89 m. The two additional low camera positions are **not** a lower flight route; their positions differ by 2.687 cm and were captured at different simulation times. Their near-identical total coverage is informative, not a claim that every moving pixel or animation is stable.

## Independent shader filter check

The median player should not lose the paired paint whenever a thin line crosses a subpixel. `export-filter.mjs` creates the normal game bridge, compiles the registered standard source, and extracts the exact live CDF and four-band expressions, not a mock string. `verify-filter.py` runs them on a floating-point WebGL2 framebuffer. The CPU reference independently integrates each cross-section by integrating the allowed line length over a rectangular pixel. It also sweeps 16 subpixel phases at three footprint sizes and measures the integrated width of each coloured pair (`0.26 m` yellow, `0.28 m` white).

```sh
node --experimental-strip-types tools/qa/confederation-deck-paint/export-filter.mjs "$WORK/filter.json"
python tools/qa/confederation-deck-paint/verify-filter.py "$WORK/filter.json" --out "$WORK/filter-evidence.json"
```

The [recorded floating-point result](filter-evidence.json) covers 925,696 comparisons including highly anisotropic angles, with less than 0.000015 worst absolute coverage error. This is **pixel coverage** in the unlit filter, not a measure of physical paint width uncertainty, colour matching, frames per second or full-scene stability.
