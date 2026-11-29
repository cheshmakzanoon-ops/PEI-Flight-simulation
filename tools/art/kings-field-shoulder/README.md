# Kings fields: survey-based terrain comparison

**Survey-based terrain and its evidence.** The original detached study below predates the [playable, warm-Dispatch integration](standard/). The released game reuses the authenticated geometry packet, not the study harness. Start with the [paired images and findings](../../../docs/qa/kings-field-shoulder.md).

| Folder | Contents |
| --- | --- |
| [source](source/) | Registered source, frozen author/sample rules, exact mesh generator, rejection/repair of the original collar, independent geometry and same-campaign spatial holdout receipts. No downloaded laser points or author elevations. |
| [geometry](geometry/) | Derived little-endian numerical mesh in an authenticated 68,699-byte gzip, its face-parent table, wire description and resource accounting. No source imagery. |
| [native](native/) | Isolated ordinary-route build/capture, two native framebuffer receipts, projection verifier and image-plate recipe. No runtime option or mounted contact. |

**Historical replay:** run the original `native` and `physical` capture recipes in the [pre-promotion checkout](https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation/tree/9c7eed4e6f19f8000f7fc3baa73428026aaacfaa/tools/art/kings-field-shoulder). They deliberately compare the original application with a private mesh injection. Do not layer their injection over today's playable route. The source/geometry files remain usable independently.

### 1. Restore and check the signed mesh offline

From the repository root, choose two new empty directories. Python 3.11+, NumPy, SciPy and pyproj are required for the independent geometry test. The archived bake used SciPy 1.15.3 and pyproj 3.7.1; hashes are exact, not tolerances for a changed toolchain.

```sh
T=tools/art/kings-field-shoulder
G="$(mktemp -d)"
python3 "$T/restore.py" "$G"
python3 "$T/source/geometry.py" "$G" 24d1fcb1c2835fb79378d66ab60a5e59c53f7a763514e182519983d3879fb500
```

The first command checks all 21 non-raw entries of the **original** 22-entry pre-unblind seal, including every produced binary. The one omitted entry is the author-only unaltered upstream elevation table. To independently regenerate all 22, run `python3 "$T/restore.py" "$(mktemp -d)" --online-author` with GDAL Python bindings and Requests. The original custodian fetches only the exact conditional COG byte ranges, exports just the registered author cells, and requires the signed original bytes; a changed server response is an error, never an alternate sample. [Author receipt](source/author-custody.json) · [Original point-cloud holdout](source/HELD-ONE-SHOT.json). The latter is an archived aggregate; replay after its publication is **not a new blind test**. It contains no individual laser heights. The held scorer requires an empty receipt location, checks the exact input seal, uses bounded conditional transport, and intentionally will not overwrite this earlier result.

### 2. Repeat the native comparison in a temporary game copy

Use Node 24 and the repository’s installed locked dependencies (`npm ci`). The Python runner also needs Pillow, NumPy, Playwright and Chromium. Set `PEI_CHROME` if not using the Playwright or system Chromium. A hardware or engine change may make exact original pixel hashes differ: keep the new raw receipt and re-score its own projections; do not replace the archive.

```sh
T=tools/art/kings-field-shoulder
W="$(mktemp -d)"
python3 "$T/native/prepare.py" "$W" --repo "$PWD"
python3 "$W/qa/serve.py" --port 4801
```

With the server running, in a second shell using the same `T` and `W`:

```sh
python3 "$W/qa/capture.py" http://127.0.0.1:4801 "$W/raw"
python3 "$T/native/native-review.py" "$W/raw" "$PWD" "$W/geometry"
python3 "$T/native/plate.py" "$W/raw" "$W/comparison.webp"
```

The copied game boots on the normal `?departure=kings-fields` route; no production file changes. It renders both states inside a native Three.js frame after the terrain tile is ready, with separate ownership diagnostics, then restores the original. All eighteen raw PNGs, including ordinary and rollback frames, are required by the independent scorer. The SVG-free, lossless plate uses unamplified native pixels, nearest-pixel crops and DejaVu Sans. The source/build recipe was checked against main at `afbb4c1e`; the operational main and relevant terrain/flight code match the captured version. See [source geometry](source/GEOMETRIC-V2.json), [native capture](native/native-receipt.json), [un-padded independent world projection](native/NATIVE-FINAL-REVIEW.json), and the [literal acceptance rules](source/ACCEPTANCE.md).

Data credit and limitations: Natural Resources Canada, [High Resolution Digital Elevation Model](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995) and [LiDAR point clouds](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947), [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). This is historical soil geometry interpreted in the simulator. It is not an independent capture date, navigational surface, current field survey or released change in landing response from this detached study alone; see the [playable successor](standard/) for measured ground contact.
