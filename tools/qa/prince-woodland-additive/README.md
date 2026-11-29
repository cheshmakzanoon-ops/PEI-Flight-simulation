# Detached Prince woodland branch replay

The shipping source is not patched by the procedure. It materializes the
exact original stock app at commit `38d3e55` in a separate new directory,
adds the six frozen, detached TypeScript units and the single diagnostic
call-site, reconstructs all 20 typed source tensors, then checks the
frozen source and bundle SHA-256 values. This is not a player option.
Use the project's pinned dependencies and Node version, plus Python with
Pillow, NumPy, SciPy and Playwright, and a local headless Chromium executable.

From a checkout with its original public world assets and `npm ci` done:

```sh
R="$(mktemp -d)/prince-branch-replay"
python tools/qa/prince-woodland-additive/prepare.py "$R"
python "$R/qa/serve.py" --port 4867
```

In another shell, using the same value of `R`:

```sh
export PEI_CHROME=/path/to/chrome-headless-shell
python "$R/qa/capture.py" 4867 "$R/raw"
python "$R/qa/score.py" "$R/raw" > "$R/direct.json"
python "$R/qa/plate.py" "$R/raw" "$R/primary.webp"
```

The game runs on loopback only and blocks other origins. The workflow
does not manipulate game state, RAF, the camera, or course input; it
selects the fixed departure and clicks its actual Begin button, then
records its earliest eligible normal and companion frames. A different
machine or graphics stack may reach the interval at a different valid
pose. Do not select a new time, a different camera, or a favorable
capture to match the archived scores. A successful recorder invocation
means evidence was captured. It does not mean the artwork passed.

The originally invalid no-frame V1 was a diagnostic-only GLSL dynamic
component index error. The frozen V2 uses literal components and changes
no shape, texture, exposure, gameplay, or acceptance threshold. The
complete V2 remains a **HOLD**. See the [native comparison, results and
evidence limits](../../../docs/qa/prince-woodland-depth/additive-hold/).
