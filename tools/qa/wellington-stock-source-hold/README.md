# Wellington: a native stock test stopped at Dispatch

This test froze two would-be natural flight windows over two existing Wellington village roofs before opening the renderer. Both projected old roofs cleared the independently modelled terrain, opaque stock buildings, aircraft and conservative tree-card bounds. That CPU forecast was not a native visibility or roof-fit result.

The original, unmarked Three.js batch reached the native 1080 × 700 default four-sample rendering path at Dispatch. The renderer reported one linked original building draw, 24,897 vertices, the planned 54 m virtual starting clearance, both exact original shader strings, and five exact vertex lanes. The sixth lane, UV, did **not** match the predeclared digest. The one run stopped before trusting Begin, saving flight frames, or measuring optically usable roof pixels. Even the HTTP atlas byte checks, which were due after this check, did not run. The receipt's expected atlas field is application state, not independent transport evidence. No model, flight, or player asset changed.

## The mismatch is reproducible without changing the simulator

A one-unit change at the last binary64 place of the local longitude scale moves the starting x-coordinate by roughly 1.46 × 10⁻¹¹ m. Re-emitting the same public atlas source and stock building emitter on the CPU reproduces the observed complete UV hash and exact native start x/y/z. Only 90 of the 49,794 Float32 components change (14 U and 76 V, across 78 vertices), with a maximum absolute magnitude of 1.238 × 10⁻¹¹ UV units. The changes belong to three pre-existing non-target farm/home rows; neither proposed Wellington study roof changes UV. The five other lane hashes and the world placement matrix are unchanged. Replacing the Euclidean-length call with a direct sum-and-square-root control changes no words on any variant. This explains the different output without accepting the observed digest as the new expected result or performing another flight.

Run the offline diagnostic with the pinned Q690 checkout (0753b11087cc096e6bd0d1254776e06846fdee85), locked npm dependencies, and Node v24.22.3:

    node tools/qa/wellington-stock-source-hold/replay.mjs /absolute/path/to/q690-checkout

[Dispatcher receipt](dispatch-held.json) · [Frozen site and cuts](PRELOCK.json) · [Independent CPU visibility forecast](FORECAST-CLOSURE.json) · [Exact word comparison](uv-word-diff.json)

The detached browser source patch, driver and expected build receipts record what was actually attempted. They are not installed in the player or instructions to reopen the held optical trial. A new protocol should predeclare exact, independently generated platform inputs before a run; it must not silently disregard UV differences. The scenario is virtual, not navigation guidance.

[Independent longitude-scale and per-source-row diagnosis](UV-CAUSE.json)
