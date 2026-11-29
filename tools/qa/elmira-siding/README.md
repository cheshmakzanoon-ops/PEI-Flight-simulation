# Replay the existing lower wall, without adding materials

Use a fresh detached checkout at `83fe97a3b84786886083bcba6f4f5089ce641a54` with Node 24 and the lockfile dependencies. From this folder copy `PROSPECTIVE.md`, `build.mjs`, `serve-local.py`, and `capture-pilot.py` into the fresh root, and copy `elmira-stock-pilot.ts` to `src/`. Apply the zero-context observer patch only in this detached copy and verify `sha256sum -c path/to/this/FROZEN.sha256`. It is a readback observer, never a player change.

Run the TypeScript check, then `node build.mjs`. Start `python3 -B serve-local.py --port 4904`. With local Python Playwright, Pillow and NumPy installed, set `PEI_CHROME` to the headless Chromium binary and run `python3 -B capture-pilot.py 4904 ./raw-new`. The genuine flight uses the original departure and controls; do not adjust windows or receiver after seeing a result.

From the unchanged checkout run `python3 -B check-live-stock.py PATH_TO_ORIGINAL_REPO PATH_TO_CAPTURE` to reproject the three exact existing triangles and rehash the original color, markers, restored frames and queue. The earlier broad-role pilot had an exact button-label observer refusal, then a parser error before its second frame was persisted. The narrower registered pilot archives both native frames before parsing and never treats either earlier partial check as proof.
