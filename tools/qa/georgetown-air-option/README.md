# Verify the optional Georgetown woodland flight

The production effect runs only on the explicit Dispatch option. These **disposable** diagnostics never alter the ordinary installation. For a small no-browser replay use `python tools/qa/georgetown-air-option/verify.py` in the checkout (Python 3, NumPy, Pillow). It verifies the full-resolution signed RGB/color-difference data, projected exterior, actual linked programs/VAOs and recorded controls; it does not regenerate recorded backgrounds from hashes.

For an actual new capture, install the project-pinned dependencies, use Node 24, Git, GNU patch, Python 3, NumPy, Pillow, Playwright and a compatible WebGL 2 Chromium. From the repo root:
```sh
t="$PWD/tools/qa/georgetown-air-option"
python "$t/prepare.py" /tmp/pei-forest-live optical
cd /tmp/pei-forest-live
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4849
```
In another terminal use `PEI_CHROME=/path/to/chromium python /tmp/pei-forest-live/qa/capture.py 4849 /tmp/pei-forest-live/new-raw`. Do not fly or change cameras during the capture. The program hash and native roles are invariant, but wall-clock timing can change the first eligible simulated tick and streamed roots. Preserve attempted captures and apply the published thresholds, not an exact-PNG requirement across drivers. The wholly independent indicator can be replayed with `python tools/qa/georgetown-woodland-air/independent-native.py /tmp/pei-forest-live/new-raw /tmp/pei-forest-live` (Pillow, NumPy, SciPy).

For true uninstrumented menu controls, run the same preparation/build with a separate destination and mode `product`, serve there, then use `python qa/lifecycle.py PORT NEW_RAW_DIRECTORY`. Mode `stress` produces the separate location/fault/timing negative; start `python qa/serve.py --port 4851` and `python qa/unbounded-response.py 4852` from its isolated root; use `python qa/stress.py 4851 4852 NEW_RAW_DIRECTORY`. The latter server alters only the optional same-origin verifier response under a controlled fault; the normal atlas image remains genuine. These local servers should never be deployed.

The two business-logic patches and seven exact modules in `trial-pins.json` identify the private trial profile. The browser hook is confined to a generated QA copy. The bound program+VAO and shadow are observed inside the real indexed-instanced submission, below a stable observer installed at renderer construction; the underlying product controller receives normal readiness and trusted click events, never a testing grant. The palette and gate-off forks are diagnostics only. The original stock image and the true mounted image are not diagnostic-material images.
