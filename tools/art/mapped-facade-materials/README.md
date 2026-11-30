# Additional façade families — detached Three.js art prototype

Five building types from the exact dated ODbL/AEB proposal, but only generic fallback wall material. No claim that a building presently has these colours, openings, storeys, trim or masonry. No authored outline, roof, photo, texture, building floor or foundation geometry is supplied. The immutable existing 928 detailed homes are disjoint. This proposal does not use Gower, Parkdale, Holman or campus hold loopholes, and cannot install or make itself available in the game.

## What is here

- facade.ts: deterministic per-side encoding and exact old single-shell geometry/fallback checks, standalone CPU shading mirror and a pure exact-old-shader fork.
- provincial-wall.glsl and swatches.json: original material and shared palette, converted into generated.ts by generate.py. Moderate, clear architectural grouping rather than new detail across every panel. No swatch implies true cladding.
- PANELS.json: five deterministically selected source-only examples, each nearest the role's median footprint area among replayable ordinary quads and then widest valid side.
- METER-FOOTPRINTS.json, CPU-FACADE-PLATE.png: pure closed planar samples of old vs proposed RGB at .25/.65/1.0 m/px, basic double-precision ACES case, zero-gain legacy parity and no flicker/dither assertions beyond the analytic continuous-filter oracles. The image is just numeric pixels at 4×, not a flight render.
- Q1200120-CPU.json: separate fixed six-row diagnostic for the prospective eastern Charlottetown area. It records legacy span/word custody and actual control shaders, not a signed camera/scene/GL admission.

## Gate and resource notes

No additional GL data or shade if not explicitly installed. A hypothetical reviewed host may use one extra unnormalized uint16 lane with four words per existing vertex, as a normal Three attribute converted to float, and pfaGain hard bound to 0 or 1. Existing opaque road/terrain/weather/glazing arrays are not touched. pfaData is flat: W and H are in 1/80 m steps, datum is shifted +8 m, last word packs category, pigment, and stable procedural phase. Width and height derived from existing emitted quad, same common horizontal datum on the entire participating shell. Paint doesn't silently change physical depth, normals, sun response or old post processing. Existing stock derivative expressions run at their original position for neighbours even when art is active; input fwidth for new bands is taken on smooth original U/world Y before new fragment branches. The product of independent footprint integrals is a conservative approximation on rotated planes; it is not native sample proof. Zero gain, unknown lane, non-wall and old excluded roles take the literal legacy arithmetic. This is CPU/source neutrality, not guaranteed GPU byte equality before actual native tests.

Use makeLane only after independent signed tile/record and full exterior actor eligibility; do not trust a browser marker to prove that authority. It rejects overlapping, non-generic, malformed, incomplete and fitted old wall arrays, then declines whole shells beyond the fixed toe variation reserve. It only fills original four-lane words, preserving all other source storage. forkSources requires the exact caller-pinned original pair, verified anchors and no townWallFit shader. Production registry, program, sorting, callback and EBO/VBO authority remain deliberately out of scope here. Actual q1200120 input uses 123,504 additional bytes only if enrolled, zero optional draws/samplers in the design. No FPS, device ABI or province-scale memory guarantee.

The treatment is brighter than the office-like legacy repetition in the fixed numeric samples, by ~13–25 coded mean luma, largely from removing false broad dark windows. This is a visual risk not a proven result. Look for natural local contrast and a plausible neighborhood at 1×, not luminous stripes, blank walls or dramatic exposure steps. No native shader linkage or images were attempted. Close visual/readback and repeat/restore against genuine player flights are required before considering adoption.

## CPU reproduction

Set C to the original Three.js repository and I to the exact signed intake JSON. Use Node 24 experimental-transform-types. Use its pinned node_modules from this workspace; no package fetch.

    python generate.py
    ../../../node_modules/.bin/tsc -p tsconfig.json
    node --no-warnings --experimental-transform-types sample-source.mjs "$C" "$I" > PANELS.json
    node --no-warnings --experimental-transform-types prospect-q1200120.mjs "$C" "$I" > Q1200120-CPU.json
    node --no-warnings --experimental-transform-types --test facade.test.mjs
    node --no-warnings --experimental-transform-types evaluate.mjs meta > METER-FOOTPRINTS.json
    node --no-warnings --experimental-transform-types evaluate.mjs art | python plate.py CPU-FACADE-PLATE.png

The private input roster is ODbL and independently verified. The output art itself is original mathematics, not copied site material. Do not turn the geometry or identity tables into a list of alleged current property features.

The [detached role data](../../../data/odbl/facade-candidates/) supplies broad source associations. Nothing here is loaded by Standard or the preview profiles. The plate is an analytical material diagram, not a flight screenshot or a measured current building finish.
