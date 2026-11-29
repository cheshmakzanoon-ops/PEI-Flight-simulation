# Reproduce the Georgetown 1.5× render-target validation

These tools create a temporary copy. The player's ordinary installation
and tracked checkout are not edited. Use the project-pinned Node
dependencies, Git, GNU patch, Python, NumPy, Pillow, Playwright and
local WebGL 2 headless Chromium. The preparer reconstructs the exact
successful instrumented/player bundles before any browser run.

From the repository root:

```sh
t="$PWD/tools/qa/georgetown-retina-viewport"
r="$(mktemp -d)/georgetown-hidpi"
python "$t/prepare.py" "$r" optical
python "$r/qa/serve.py" --port 4868
```

In another shell use the same paths:

```sh
export PEI_CHROME=/path/to/chrome-headless-shell
python "$r/qa/capture.py" 4868 "$r/raw"
python "$t/qa/independent-native.py" "$r/raw" "$r"
python "$t/qa/plate.py" "$r/raw" "$r/native-comparison.webp"
```

For the real controls use a separately prepared directory with mode
`product`, serve on another loopback port and run
`python "$r/qa/viewport-controls.py" PORT "$r/raw"`. Runs may choose
a different first valid simulation tick, but not another camera,
departure, pose policy, or action. No synthetic grant or resize is used in
the two optical views. The product test uses a literal card click and a
trusted Begin. Its deliberate one-pixel resize is not an optical capture.

See the [published native evidence](../../../docs/qa/georgetown-woodland-air/hidpi/).
