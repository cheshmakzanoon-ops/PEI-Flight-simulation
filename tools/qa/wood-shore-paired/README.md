# Reproduce the real Wood Islands paired capture

This QA tool is **not** part of the shipped simulator and has no production import. It instruments a new disposable copy of one pinned, ordinary V3 source tree; it never patches the checkout in place. Use it only for the specific lazy Standard shore option. Previous broad-visibility exercises and synthetic bank studies are not valid substitutes.

1. Start with the matching simulator checkout, its licensed local world data and its locked Node dependencies already installed. Linux, git, Node ≥22.12 and Python 3 are required. For pixel capture, also provide Pillow, NumPy, Python Playwright and a WebGL2/SwiftShader-capable headless Chromium. Rendering should run inside an isolated, nonprivileged ephemeral QA container, not a general browsing profile.
2. Verify and rebuild the private draw fixture without starting any browser:

   ```sh
   python3 tools/qa/wood-shore-paired/replay.py . /tmp/new-wood-build
   ```

   The script validates the ordinary source and QA files, applies a small hook to the copy, runs strict TypeScript, compiles through Vite, and requires the exact sealed output manifest. A different compiler, source or shader revision is a **new test target**, not a replay pass.
3. Run a full replay in a different fresh directory by adding `--chrome /path/to/chrome-headless-shell --lock /path/to/pei-native-runtime-serial.lock`. All software Chromium tests on the host must share that same advisory lock. `--port 4712` binds loopback only; choose another unused unprivileged port if necessary. The capture refuses external requests, starts via the actual Dispatch button, and records three predeclared normal flight windows. Raw full frames, GPU input bytes, full linked sources, ordinary continuity, and independent scores stay inside the output directory. Navigation inputs, sequence/camera and freeze windows are the original route, not a generated camera tour.
4. The lock is not a background service. The private HTTP server and temporary Chromium profile are local and stopped at the end. No source is committed, downloaded or published by the tool.

Only `src/main.ts` in the copy receives the fixture hook. The additional `paired-wood-v3.ts` is a read-only observer of the actual renderer plus independent diagnostic color passes; it never replaces or supplies a product underlay or edits the underlying gate. The underlying algorithm, standard world, render material, camera and flight physics remain the real originals. See the companion receipt under `docs/qa/wood-islands-coast/standard-option` for what this test does and does not establish.
