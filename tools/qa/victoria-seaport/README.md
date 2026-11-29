# Ordinary Victoria flight comparison

This source-local witness compiles the real game with capture hooks only in a temporary copy. It loads the ordinary Dispatch screen, selects Victoria and clicks **Begin flight**. The normal Chase camera advances under normal flight dynamics; no fixed camera is substituted. The actor must be present with the real local building tile, not merely constructed in RAM.

At identical camera, live scene and sorting, intercept only the museum's actual `renderer.renderBufferDirect` call. The *stock* image suppresses exactly one draw; the ordinary and restoration renders use unmodified source geometry and materials. Magenta/green flat draws trace its opaque footprint. A projected authored prism provides a second spatial guard. Other native submissions stay in the same order. This tests one building, not province-wide photo-realism or frame rate.

For replay use the checked game and its locked dependencies. In a temporary directory create `app/` as a working copy with `src/`, `tools/`, `public/`, and package/Vite configuration; copy `capture.py`, `snippet.txt`, and `serve.py` from this folder into a sibling `qa/`. Insert `snippet.txt` inside a diagnostic-only branch of the ordinary update immediately before `if(diagnostic&&capeLightPreview)`. Build the instrumented app with Vite, `outDir` pointing at sibling `build/` (`copyPublicDir:false`; it uses `app/public/`). With Python, Pillow, NumPy and Playwright, set `PEI_CHROME` to a compatible Chromium executable and run:

```sh
python qa/capture.py "$WORK" 4741 native-final
python score.py "$WORK/native-final" --plate "$WORK/victoria.webp"
```

The capture launches a localhost-only fixture, blocks nonlocal browser requests, and writes large raw frames only in the chosen working directory. Exact hashes need not match across rendering backends; same-frame restoration, placement, observed calls and scope checks must still hold. No source photograph serves as a texture or ships with the game.
