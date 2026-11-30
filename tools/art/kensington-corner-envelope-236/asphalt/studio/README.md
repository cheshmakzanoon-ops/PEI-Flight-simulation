# Kensington: original dry asphalt on the same seated ribbon

A detached **material-only** study, not a paving survey or a simulator option. Both the honest old arm and the candidate use the same preceding Kensington 54 upward triangles, exact old linear NRN RGB carrier, exact 18 terrain triangles, building model, 3.7cm virtual model clearance, view, light, shadow behavior, depth/raster state and number of real draws. The original browser is not needed for a compile or replay check and no game files were edited.

## Why the boundary is here

The archived original native owner `road:-7,1` retained its complete 9,258 position, normal, color and normalized Int8x2 roadSurface buffer. The eight original source faces underlying the 532.92255m² local crop use signed edge codes -127/+127 and paved class 64 only. `extract-road-chart.py` jointly and independently checks those genuine native draw ABI/byte hashes, all 54 clipped faces and each actual original parent triangle and f32 RGB; one rotated metric chart agrees within 13.05 micrometres, including the seated Float32 XZ representation. Physical edge emphasis can occur only in the inner .51m of these two modeled longitudinal edges, fades before the outline itself, and never follows the two artificial crop caps. No claim of actual material, roadway width, widening, curbs, linework, repairs or measured shoulders.

## Original art

The near material tempers the brown toward a mostly neutral cool asphalt; modest uneven transverse laying/aging varies by actual metric coordinates rather than tiled stripes, and inset worn edge patches retain a warmer local stone tone. Original seeded pebble and binder shapes are represented by one 256² RGBA procedural tile, twice sampled with different orientation and noncommensurate trailing lengths. No photo, new geometry, gloss layers, emissive pixels or alpha thresholds. Mip generation/trilinear sampling and explicit per-fragment gradients precede the samples; unresolved stone fades .056 to .187m/px, higher frequency tarmac loses contrast before grazing aliases, and all effect is literally away at 2.55m/px. Roughness never decreases below the exact old .92 and old depth and alpha code is untouched. The shader has no new geometry lane, draw, export or external textures; one owned finite 256KiB mip-base tile. This is not a runtime performance claim.

`makeAsphaltFinish(chart)` is reusable on a separately authorized, uniformly oriented, metrically straight **detached** road ribbon whose firmly established true side directions and local transform are provided. This is not a drop-in provincial tile shader: actual game roads use a different material + optional peer maps, and curved/compound chart projections and other sources need separate proof. The immutable older shape and road-color signatures must be independently requalified for any future geometry (including connected terminal grades).

## Independent reference and no-browser tests

```sh
sha256sum -c SOURCE.sha256
sha256sum -c BUILD.sha256
node_modules/.bin/tsc --noEmit
node --no-warnings --experimental-transform-types --test asphalt.test.mjs
python3 check-glsl.py
node_modules/.bin/vite build
```

Pinned Three r187, TypeScript and Vite are used. `assemble.mjs` captures the actual r187 complete program templates with a pure source sink. The six CPU shaderc stages use the same ES300-to-310 and legacy `average` compatibility rewrite for the SPIR-V parser; neither modification is used by the viewer. A deliberate reserved word is refused. This is grammar/preprocessor validation, not native uniform linkage or appearance. `PAVED-CHART.json` is derived independently from the private archived CAST reference by `python3 extract-road-chart.py /path/to/authorized-north-cast`.

### Separate future optical review

Serve the exact built artifact `dist` on a loopback origin. Use `?lens=street`, `edge`, `overview` at the exact 1200×760 DPR1/4× old cameras. `window.roadFinishReady` appears only after an actually submitted pristine original road with exact linked VAO/float buffers, model-view and projection, and no raster/SHADER state fault. `window.roadFinishStudy.paint(phase)` is synchronous and restores the old object material and callback immediately after the draw without overwriting the completed readback. Use `original`, `neutral`, `roleA`, `roleB`, `active`, `repeat`, `restore` in that order. Only original and restore use the untouched baseline material; the substitute carries real gain=0 until active. Both markers are literal final RGB after colorspace, fog and dithering and do not mark another object or edit depth. Do not attempt an active trial unless current neutral, control and ownership checks pass. `readRGBA()` provides base64 physical bottom-up RGBA of the completed draw, and `programs()` returns actual linked protected sources to archive separately.

A future archive with `{"lenses":{"street":{...},"edge":{...},"overview":{...}}}` contains exact phase keys in the order above, each entry `{"frame":paintReturn,"readback":"BASENAME.rgba-bottom-up","readbackSHA256":"…"}`. `python3 score-road.py ARCHIVE.json` compares physical bytes, exact stable controls and ordering, old/new linked roles and exact alpha, and conservatively clips the true unchanged projected P/mesh to closed per-pixel SAT in both precision paths, without dilating it. Positive gates in each scope: >20k pure actual road pixels, ≥12% (and ≥320) pure road pixels changing by ≥5 codes, bounded P99≤35 and resolved regional luminance variation ≥1.6 code P90−P10. Zero visible exterior change is mandatory even when the opacity or role classification is not known. Never count blended markers as pure. Human 1× veto remains mandatory: do not accept a gray wash, hard repeated strip or markings, out-of-scale glitter/microdither, wet gloss, opaque dark rail, excessive contrast on building-adjacent pavement, or erasure of the existing grass and grade contact.

No browser was started in making or sealing this material; the prior successful images prove only the road geometry predecessor, never this finish. No real-world pavement, field installation or changed flight.
