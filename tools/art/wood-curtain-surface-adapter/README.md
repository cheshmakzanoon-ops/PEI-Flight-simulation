# Original opaque curtain surface adapter · lab only

A reusable Three.js/TypeScript roughness treatment for a **separately authenticated** non-indexed ordinary curtain draw. It keeps the original linear colour ratios rather than adding pigment, measured strata, strong cap or a wet band. It makes short edges and friable dust read out of the original light. The exact same source geometry, UV, selected primitive addresses, atmosphere, log-depth and output transfer remain inputs. This package contains **no** Wood Islands role claim, real-world coordinates, photographs, texture, model or scene installation. It cannot open a shoreline, make a sea/wet classification, or decide which existing actor supplies a screen pixel. Nothing in the application uses it.

The earlier bank study was independently read before authoring: dark cap median linear Y .061 vs mid-bank .137; fine detail delta RMS .00418 vs .01161 broader. The adapted material deliberately avoids those heavy broad treatment and hue cues. The initial adapter iteration over-connected edges and read like masonry, so the archived version here instead breaks them with sheltered/friable patches and a shallow smaller-scale gradient. At the longer reciprocal aperture the improvement is subtle, not a photoreal asset. See [EARLIER-CLOSE-READ.json](EARLIER-CLOSE-READ.json).

## Implementation / contract

- [wood-curtain-surface.ts](wood-curtain-surface.ts) exports exact, hashed ordinary `World` plain/aerial source preparation, and an optional **non-installing** bracket `prepareWoodCurtain(seat, pin)` → `withDraw(drawArgs, "off" | "neutral" | "active", drawExactlyOnce)`. Off, failed, nested, disposed, wrong receiver or wrong renderer/camera/geometry/material/group calls back once with the passed unchanged material. A synchronous callback that throws still restores the separate gain to zero. The helper does not install any callback, change the app or mutate `mesh.material`.
- Subject requires separately pinned **whole** P/UV bytes, literal selected P bytes, non-indexed identity actor with original opaque state and one interval of complete original flat quads with six-address boundaries. A bounded `flat` vertex selector from `gl_VertexID` keeps other quads in the same submitted draw exact; there is no attribute, geometry replacement, range split or new draw. Original texture/sun wrappers are shallow-borrowed; this shader links no sampler and reads only the original `sun` value. Full CPU bytes are verified again on each opt-in bracket, not per fragment and not when off.
- In active fragments, true existing position derivatives give a canonical outward normal with the original `gl_FrontFacing`, plus sample bandwidth in the admitted along-wall metre basis and height from already-existing incoming world position. Two fracture scales and filtered coarser/finer slopes add limited relative lighting, not displacement. No additional colour, time-derived strata, cap or wet region. Old optical shade at and below literal stock sea Y −.055 m is untouched, with a screen-footprint rise immediately above it rather than an asserted tidal/wet elevation.
- An external host must certify its actual sorted native submission/linked source/VBO/renderer and opacity ownership, with reciprocal live peer protection. The adapter does not inspect the GPU or certify geography. A shaded or layered foreground, another legacy/repair profile, an indexed/changing actor, or an unknown multi-owner is not granted permission. This strict lab is not a recommended runtime hook without that work and independent native feasibility.

## Actual stand-alone proof

[Full frames, literal crops and marker masks](studio/) are synthetic opaque roles drawn with the same r187 ordinary curtain shaders and game near/far/log-depth transfer, not PEI flight footage. Plain and Aerial-expanded programs were independently linked in Mesa GLES 3.2; the Aerial shader is on its near-range branch in these views. RGBA8/D24 4×, no dithering; one old curtain draw in each run (with an unchanged separate context draw). Original → separately linked gain 0 → gain 1 → original → repeat are exact for the defined controls. Opaque alpha, outside the selected plane, pure synthetic water/ground/foreground, remaining original curtain quads and literal exposed-below-ocean samples stayed byte-exact. Resolved D24 readback is numerically exact at every pixel and nonvacuous, not an assertion about reading individual hardware samples.

| Synthetic lens | Pure selected | Pure pixels changing >1 RGB code | Pure below ocean in separate exposed negative |
| --- | ---: | ---: | ---: |
| west | 5,026 | 2,152 | 602 |
| east | 1,996 | 165 | 218 |
| close | 49,001 | 29,239 | 6,471 |

The RGB counts quantify the modest lab response, not geographic worth or a release. In particular the further reciprocal body remains subtle. See the exact per-profile [receipt](studio/receipt.json).

## Repeat

Run from the repository checkout containing this adapter. Use that checkout as `PEI_REPO` if it retains the three pinned shader strings; otherwise point `PEI_REPO` at a separate stock source checkout (for example, commit `2821a11f45d3d76c2b7852e750a2e940e14a0533`). Requires Node 24, Three.js r187/TypeScript, Python NumPy/Pillow and Mesa EGL/GLES with `GL_NV_read_depth`; no browser or connectivity. It refuses unknown source/output overwrite.

```sh
export PEI_REPO="$PWD"
A=tools/art/wood-curtain-surface-adapter
(cd "$A" && sha256sum -c SHA256SUMS)
./node_modules/.bin/tsc -p "$A/tsconfig.json"
node --experimental-transform-types --test "$A/curtain.test.mjs"
OUT="$(mktemp -d)/fresh"
bash "$A/capture.sh" "$OUT"
python3 "$A/compare-capture.py" "$A/studio" "$OUT"
```

Historical visual basis is qualitative only: [Gordon Leggett, 10 Sep 2022](https://commons.wikimedia.org/wiki/File:2022-09-10_01_View_of_Wood_Islands_Lighthouse,_Prince_Edward_Island,_Canada.jpg) (CC BY 4.0), [Gordon Leggett, 21 Aug 2021](https://commons.wikimedia.org/wiki/File:2021-08-21_04_MV_CONFEDERATION_-_IMO_9050008_entering_The_Cut_at_Wood_Islands,_PEI_Canada.jpg) (CC BY-SA 4.0), [Canadian Hydrographic Service ATL108](https://publications.gc.ca/collections/collection_2023/mpo-dfo/Fs74-50-2023-1-eng.pdf) chapter 3 §§113–114. They do not identify a measurable live face or a substrate for the stock foreground. No image pixels or method deriving them were used.
