# Hunter River · untouched Standard roof visibility

This is a historical renderer check, not a scene modifier or a download of roofs. The fixed original renderer is commit `4051408d0325cea6bbad0d777b4b8504c279ee8d`. The visual and compact copy of every nonzero diagnostic response live in [regional QA](../../../docs/qa/regional-roof-screen/hunter-stock.md).

**Quick replay** (Python 3 with NumPy and Pillow, no survey/network/browser):

```sh
d=docs/qa/regional-roof-screen
t=tools/qa/hunter-stock-native
python "$t/capsule.py" check "$d" "$d/hunter-stock-source.json"
```

The 420×170 clean panels reproduce original colour pixels 1:1. The sparse XORs reconstruct all observed diagnostic samples from both native 1200×760 apertures; the full unchanged backdrop is omitted. The verifier checks the literal eight and six old upper triangles against each signed pixel square. CPU stock emission (Node 24 and the pinned r187 dependencies) can be replayed without source elevations:

```sh
node --experimental-transform-types "$t/emit.mjs" "$PWD" browser > /tmp/pei-hunter-stock.json
cmp /tmp/pei-hunter-stock.json "$d/hunter-stock-source.json"
```

**Optional full run:** use a clean checkout with its locked dependencies, Python Playwright and a four-sample WebGL2 Chromium. No new remote assets are required.

```sh
repo="$PWD"
python "$t/prepare.py" /tmp/pei-hunter-native-control
cd /tmp/pei-hunter-native-control
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4844
# Another terminal, from /tmp/pei-hunter-native-control:
PEI_CHROME=/path/to/chromium python qa/capture.py 4844 raw
python "$repo/tools/qa/hunter-stock-native/replay.py" raw "$repo/docs/qa/regional-roof-screen/hunter-stock-source.json"
```

The browser visits only the local origin, performs the trusted default Begin action, and uses normal controls and camera. Marker substitution occurs *after* Three’s regular render-queue selection. The original coverage, geometry, terrain, lighting and other draws remain. Actual clock, one-off streaming and browser implementation may vary on another machine; failures are not permission to pick new cameras or to represent diagnostic colour as game art.
