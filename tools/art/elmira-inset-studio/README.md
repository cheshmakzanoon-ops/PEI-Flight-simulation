# Elmira railway station: two original 3D interpretations

![Matched Three.js track-side views. The 0.90 m design is left and the 1.50 m design is right.](proof/1120-track.webp)

The real station has a deep roof overhang and timber braces, but the [two-photo calibration](../../geodata/elmira-station/photo-inset/) could not establish the historic wall position. This art studio lets you see two possibilities side by side. **Neither inset, wall, window, joinery position, nor ground datum is surveyed or installed in the flight map.**

Both models keep the exact same 36 already authenticated upper roof triangles and the same translation. Original modeled siding, slate-colored skirting, fifteen closed timber braces and 180 individually recessed window panes per variant sit beneath that unaltered roof. Broader photo cues come from the [Canadian Register’s 2004 photo views](https://www.historicplaces.ca/en/rep-reg/image-image.aspx?id=4604). No photo pixels are used in the textures. The inherited dark dormer closure remains less detailed than the original glazed timber structure. In the almost edge-on track view, the short return and braces occupy only a few pixels and are not a polished in-flight render.

[Opposite angle](proof/1120-opposite.webp) · [Close view of the joinery](proof/1120-joinery.webp) · [Actual matched browser checks](proof/viewer.json) · [Geometry and roof verification](proof/independent-geometry.json) · [Physical seating audit](proof/independent-joinery.json) · [Independent native image review](proof/independent-native.json)

## Open the local studio

Install the repository’s lockfile dependencies, then run `npm run dev` at the project root. Open **`/tools/art/elmira-inset-studio/`** in the local server. Select either end or the shared close view with buttons or keys 1, 2, and 3. Each half uses one identical camera, projection, light setup and exposure. The 1,120 and 414 CSS-pixel viewer checks captured the original WebGL draw buffers, not rescaled mock-ups.

## Reproduce this version

From this directory, use Node 24 and Three.js r187 from the project's installed lockfile. The exact roof and authored meshes can be checked without a GPU. The two stage configurations never call the simulator or the network.

```sh
sha256sum -c MODEL.sha256
sha256sum -c VIEWER.sha256
node ../../../node_modules/typescript/bin/tsc -p tsconfig.json
node --disable-warning=ExperimentalWarning test-native-free.mjs | cmp - MODEL.json
node ../../../node_modules/vite/bin/vite.js build --outDir site-dist
sha256sum -c NATIVE-BUILD.sha256
```

For native rendering, serve the generated `site-dist` on a loopback port and use Python with Playwright, Pillow and NumPy: `PEI_CHROME=/path/to/chromium python3 qa-studio.py PORT NEW_OUTPUT`. A raw viewer capture first refused an off-by-one screenshot crop. The published version reads the native canvas itself, verifies its exact buffer size, and keeps the matched camera across both panels.

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada) for the original 2020 roof source. The modelling and textures of the hypothetical walls are original.

For a separately tested optical treatment of the blank dormer, open the [optional finish studio](monitor-study/). It leaves the original two models above exactly as shown.
