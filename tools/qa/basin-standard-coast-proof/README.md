# Evidence for the Basin Head measured-coast option

The measured inlet, fine bank and original footbridge/cannery use one exact
cohort. The pale sand remains a separately checked, unchanged material on
remaining dry land. This test directory does not turn the option on in
ordinary Standard or change the archived legacy experiment.

The [precommitted camera windows](frozen-windows.md), [native frame and owner
receipt](native-moving-receipt.json), [independent signed scopes](independent-native-roles.json),
[continuous sand boundary](continuous-sand-water.json), [point-mass and
ground-ray tests](solver-and-rays.json) and [late ground refusal](actual-late-ground-loss.json)
cover separate questions. Native 4× SwiftShader proofs are not device FPS
measurements, certified flight dynamics or a present-day site survey.

From the repository root with local dependencies, run a fresh
`npm run build`. Use Python Playwright, NumPy and Pillow, and a compatible
Chromium with SwiftShader. Choose new output folders outside the repo:

    python tools/qa/basin-standard-coast-proof/check-moving-roles.py \
      --checkout . --deps node_modules --out /tmp/pei-basin-motion \
      --cases candidate --chromium /path/to/chromium
    python tools/qa/basin-standard-coast-proof/check-compiled-controls.py \
      --dist dist --out /tmp/pei-basin-controls --chromium /path/to/chromium
    python tools/qa/basin-standard-coast-proof/check-late-fault.py \
      --checkout . --deps node_modules --out /tmp/pei-basin-late-fault \
      --chromium /path/to/chromium

The preferred moving replay begins through the ordinary HTML button and
compares role palettes only after the actual application paint. Its use of
temporary material variants never writes to stock sampler versions or
textures. The optional diagnostic exact P/V replay holds a separate 12 s
render clock and hides the plane in both reference arms; it is not a second
genuine flown frame or proof of changed aircraft behavior. Stock and measured
natural flights can have slightly different camera interpolation even
with matching aircraft state at the same solver tick.

No complete frame buffers or external reference pictures are included. The
two unscaled WebP crops come from the recorded actual moving player frames.

The [registered sand sampler](registered-sand-sampler.json) records the
exact native shader classification at a strict CPU projection fringe,
and the [registered comparison](registered-context-scope.json) reports
rather than discards outside-locus differences from separately rendered
pages. The [road overlay](road-facet-replay.json) checks continuous grade
against the original road mesh, and the [signed road wet-mask test](road-wet-mask-replay.json) checks that its mapped pavement remains dry.
Neither test asserts bit-identical roadway shading.

    python tools/qa/basin-standard-coast-proof/check-registered-sand-sampler.py \
      --checkout . --deps node_modules --out /tmp/pei-basin-fringe \
      --reference /tmp/pei-basin-motion/candidate/moving-receipt.json \
      --chromium /path/to/chromium
