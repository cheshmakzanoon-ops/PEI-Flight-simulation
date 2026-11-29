# Detached Seacow Head stock openings replay

This tool executes a test-only material on the pinned Standard stock renderer.
The [archive and native-scale comparison](../../../docs/qa/seacow-stock-openings/)
record what this specific two-frame run does and does not establish. Neither
the live game nor any source imagery is modified. Review the pre-render
[coverage lock](LOCK.md) and the [input clock erratum](input-clock.md).

Run with the project's pinned Node packages, Chromium, and Python with
Playwright, NumPy and Pillow:

```sh
python tools/qa/seacow-stock-openings/prepare.py /tmp/seacow-openings
cd /tmp/seacow-openings
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4840
# Separately, from the same detached directory:
PEI_CHROME=/path/to/chromium python qa/capture.py 4840 raw
```

This is a locally served instrument. Loopback is the only origin allowed in
the native test. It does not substitute scripted camera positions, resize the
native framebuffer or choose frames after looking at their rendered color.
On a software graphics backend, wall time can be significantly longer than
the simulated seconds described in the test.

From the repository root the capsule verifier independently reconstructs
full-resolution RGBA original, candidate, and diagnostic arms from the old
image and sparse replacements. It does not require Chromium or a network.

```sh
python tools/qa/seacow-stock-openings/capsule.py check
```
