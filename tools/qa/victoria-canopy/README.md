# Joined Victoria canopy proof

This is an ordinary `departure=victoria-seaport` game launch through Dispatch, followed by a second real, unmodified Chase flight position. It positively checks three owners: the historical canopy, the existing seaport light and the separately released west timber approach. It is not a screenshot from an art-only scene, and no camera is moved by the capture hook.

For each pose the normal renderer submits its sorted queue thirteen times without advancing simulation. Only the new canopy draw is suppressed for the baseline. Two different diagnostic colours on each owner preserve the genuine material, alpha test, depth, cutout texture and all other fragments. The pre/post rose/green difference vectors on the unmodified museum and board expose any hidden opaque pixels or lost coverage; a changed background behind a partly covered outline is reported separately. The original frame must restore exactly. The numerical stdout is recomputed independently from the PNG and decoded-RGBA hashes, actual draw arguments, projected volume and eight-bit colour vectors. See [contract](contract.md) and [native receipt](native-receipt.json).

For a replay, copy `src/`, `tools/`, `public/`, `data/`, `index.html` and the project's package/Vite/TypeScript configuration into a scratch `app/` with the corresponding pinned dependencies. Source data and dependencies may be symlinked read-only. Copy `capture.py`, `snippet.txt`, and `serve.py` into an adjacent `qa/` directory. In the temporary copy only, insert the snippet immediately before `if(diagnostic&&capeLightPreview)` **inside a new `if(diagnostic){ … }` block**. Build the real app into the adjacent `build/` with Vite `build.copyPublicDir:false`; the server reads the immutable game world via `app/public/`. Pin a Chromium build with `PEI_CHROME` for cross-machine comparisons; if unset, the script uses local Chromium or Playwright's installed browser. Python dependencies: Pillow, NumPy, Playwright.

```sh
python qa/capture.py "$WORK" 4751
python "$REPO/tools/qa/victoria-canopy/score.py" "$WORK/native" --out "$WORK/evidence.json" --plate "$WORK/paired.webp"
```

Geometry and source gates are backend-independent; exact pixel hashes are receipts for this capture, not promises about different devices. No external website is loaded by the simulator comparison; no full source images or raw point cloud are distributed.
