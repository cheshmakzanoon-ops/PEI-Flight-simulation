# Kings County old woodland study

This is a two-stage detached diagnostic against the exact game commit in `application-base`. Neither phase is part of the player. The canonical route, old moving camera, depth, texture, original vegetation and actual alpha-to-coverage remain in use. Both raw runs passed; the later fourth tree had no signed visible pixels in the last view. No camera or tree was replaced to make a result.

1. **Source and geometry only.** An ordinary flight recorded true native old stems, four resident mapped height tiles, stock GLSL/attribute hashes, projection, and original shadow/aircraft draws. The selector saw no images before fixing the two groups. [Selection rules](PHASE-II-SELECTION.md) and [the independent optical gate](STOCK-QUALIFICATION.md) preceded observation. Actual original heights, gaps and family choices are properties of the simulation, not an individually measured inventory.
2. **Existing visible roles only.** A separate original flight joins the fixed seven exact Float32 words per tree to the real instance epoch. Only at four genuine travel knots does the copied observer use opposed diagnostic RGB post-output. No geometry is added, old cards are not removed and real alpha/depth/sky/ground/aircraft/transparent shadows remain original. The per-root and protected marks and all original/off/restore frames were independently checked.
3. **Compact offline replay.** The [public capsule](../../../docs/qa/kings-woodland-old-roles/README.md) stores compressed coverage masks and binary endpoint codes, all readback hashes, exact receiver matrices/slots and source receipts. These masks are not opaque image replacements. Noncanonical or mixed coverage is never identified as an individual tree. This is a private-flight QA study, not a present-day field inventory, hardware performance report or released art asset.

With Python 3, Pillow, SciPy and NumPy:
```sh
python tools/qa/kings-woodland-old-roles/capsule.py check docs/qa/kings-woodland-old-roles
```

Rebuild either original native fixture in a new empty path using Node 24, the project's locked dependencies, full source history and original public assets. This never patches your working checkout:
```sh
python tools/qa/kings-woodland-old-roles/prepare.py 1 /tmp/kings-intake "$PWD"
python tools/qa/kings-woodland-old-roles/prepare.py 2 /tmp/kings-markers "$PWD"
```
From the prepared directory start `python qa/serve.py --port 4889`, then run `PEI_CHROME=/path/to/chromium python qa/capture.py 4889 /new/path/to/raw` using Python Playwright. The page starts ordinary `?departure=kings-woodland-view` and the runner clicks its actual Begin button. Shader compilation and draw capture require compatible WebGL2 four-sample coverage (the verified run used Chromium SwiftShader). A new run may reach slightly different points inside the registered 5.5m windows. It should state what happens, not demand identical images from another GPU or reselect around a failure.

To reproduce the strict *recorded* full inspection with the original raw arms and first receipt after building phase 2:
```sh
python tools/qa/kings-woodland-old-roles/phase2/replay-phase-two.py /tmp/kings-markers /path/to/recorded/raw docs/qa/kings-woodland-old-roles/original-flight.json
```
To make the compact endpoint data from recorded raw, pass `capsule.py pack DOCS --raw RAW`; `plate.py RAW DOCS` rebuilds the labelled native crops with Pillow. The captured inputs are not required to check the shipped capsule. The two self-contained freeze manifests pin source and compiled output. Source locators remain the original game's local mapped stream rather than an added external download.
