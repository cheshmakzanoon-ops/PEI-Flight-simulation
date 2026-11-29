# Runway 10 · stock and corrected Three.js checks

A temporary copy of the actual game receives the readback hook; the public game contains neither the globals nor the fluorescent observer. Use Node.js 24 (tested 24.22.3), `npm ci`, Python with Playwright, Pillow and NumPy, and a locally installed Chromium. `PEI_CHROME` can select a particular executable; no machine-specific browser path ships.

```sh
python tools/qa/cyyg10-white-blocks/prepare.py /tmp/pei-cyyg10-check
python /tmp/pei-cyyg10-check/qa/serve.py --port 4789
# In a second shell:
python /tmp/pei-cyyg10-check/qa/capture.py http://127.0.0.1:4789 /tmp/pei-cyyg10-frames
python tools/qa/cyyg10-white-blocks/score.py /tmp/pei-cyyg10-frames --plate /tmp/pei-cyyg10.webp
```

The Standard URL uses only `departure` and `diagnostics`. A real button starts the flight, and the ordinary keyboard throttle moves the aircraft; the code does not place the plane at either capture. At each station the unchanged previous material state, actual source treatment, two diagnostic scope colours, and restoration render inside one frozen real frame. Ordered native submissions, alpha, CPU-projected independent metric regions and exact restored ordinary output are checked. Movement and browser rasterization can vary, so use the local receipt for your run; the committed [receipt](native-receipt.json) exactly authenticates the original twelve raw PNGs if using those preserved frames. [Independent clipped terrain-face result](independent-receiver-scope.json) includes the fluorescent edges as well as the real RGB differences.

The program-level check uses **the actual shipping GLSL**, without the fluorescent diagnostic. A separate material uses the original land-shader factory with all original regional inputs and the new optional argument absent. The readback compares actual baseline versus the stock veto, actual corrected output, direct re-render of the baseline and final restoration under identical geometry, ordering, camera and all other uniforms. The original failing camera is recovered from 48 native projection controls ([rejected prototype](rejected-atlas.json)); the study is not the released code. The legacy versus off framebuffer must be identical, not merely visually close.

```sh
python tools/qa/cyyg10-white-blocks/reconstruct-old-camera.py
python tools/qa/cyyg10-white-blocks/verify-stock-source.py .
python tools/qa/cyyg10-white-blocks/prepare.py /tmp/pei-cyyg10-program --stock-program
python /tmp/pei-cyyg10-program/qa/serve.py --port 4792
# In a second shell:
python /tmp/pei-cyyg10-program/qa/compare.py http://127.0.0.1:4792 /tmp/pei-cyyg10-program
```

The [program receipt](stock-program.json) records the shared old/corrected draw queue, true bound texture filtering (linear magnification, trilinear mipmap minification, 4× anisotropy), and actual scoped difference counts. The [source-level check](stock-shader.json) separately proves the complete inactive land-shader template is byte-for-byte the old one for all previously supported option combinations. The screenshot plate is composed solely of game renders; it contains no aerial imagery.

To regenerate the independent face-clipping result directly from a raw two-pose capture, run `python tools/qa/cyyg10-white-blocks/independent-world.py /tmp/pei-cyyg10-frames .` with Node 24, the checkout's Three dependency, NumPy and Pillow. This intersects actual emitted triangular terrain faces and each native pixel square, rather than using the shader's sign branch or widening its bounds around observed specks.
