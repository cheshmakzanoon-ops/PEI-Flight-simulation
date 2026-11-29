# Repeat the visual acceptance

Use a clean checkout, npm ci, Node 24+, Python with Pillow, NumPy and Playwright, and a local Chromium that supports WebGL2. No third-party API credentials needed.

~~~sh
D=/tmp/pei-bridge-grade-native-new
python tools/qa/confederation-east-grade/prepare.py "$D"
(cd "$D/app" && node grade-mesh-check.mjs)
node tools/qa/confederation-east-grade/check-whole-caps.mjs "$D/app" > "$D/whole-caps.json"
PEI_CHROME=/path/to/chromium python "$D/qa/capture.py" "$D" --port 4772
python tools/qa/confederation-east-grade/score.py "$D/native" "$D/plate.webp"
~~~

The capture is made **inside the next ordinary submitted game render**, not from an independent model viewer. It takes two real Chase frames separated by at least 65 metres; a third camera is explicitly a fixed oblique counterfactual. Same-tick normal/stock/markers/restore include the rest of the app. The retired dash remains retired and the same continuous paint shader is used in both road grades. Diagnostics also require identical submission counts, triangles, sorted materials/owners, alpha, and exact restoration. Each sign mask covers *only* changed old/new triangles (positions **or** normals) or the ten adjusted instance records. Exposed water and other surfaces may reappear only where a former bridge pixel was. All input assets served locally.

Whole-cap QA uses a separate triangle-clipping implementation on **all 44 main cap meshes**, including unchanged ones; the production guard uses the actual changed-area caps. [Reduced source centres](observed-centres.json.gz) contain no raw LAS data and permit offline source comparisons. They are 2020 survey statistics from [the pinned OGL inputs](../../geodata/confederation-east-grade/README.md). Published pixels and hashes describe one pinned headless r187 capture: require the geometric/optical invariants on other renderers, not identical browser antialias bytes.
