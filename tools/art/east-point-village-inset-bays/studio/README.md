# East Point facades | same-camera studio inspection

[Compare the original and inset models at 1×](evidence/corner-native-1x.png).
The original simple shell is on the left. The exact new signed model is
on the right. The crop is the same native rectangle in both frames, with
no rescaling, color edits or painted overlays. It includes the existing
roof and massing, neither of which was redesigned.

Both portable assets are rendered in Three.js r187 on the same neutral
floor, under the same fixed directional and hemisphere lights. This is
a close artwork inspection, **not a flight-simulator screenshot**.
No terrain, trees, actual weather, street viewpoint or gameplay is
included. The visible changes are real recesses, opaque backing and
asymmetric grouping, while the roof and materials remain stylized.

| Camera | RGB changes at least four codes | Changes outside projected model |
| --- | ---: | ---: |
| Corner | 28,336 | 0 |
| Main wall | 54,364 | 0 |
| Return | 54,598 | 0 |

All 12 readbacks retain opaque alpha. Original-restored and inset-repeat
RGBA bytes match across all three fixed cameras. The literal unscaled
corner pair is x [348,799), y [176,488) in each 1200×760 capture with a
two-pixel divider. The corresponding full images and readback hashes
are in [the evidence folder](evidence/). No material, weather, or native
in-flight appearance has changed.

To reproduce the source build in a scratch copy, place the two parent
GLBs in app/public/model and link the repository dependencies to
app/node_modules. Run strict TypeScript and Vite build from app, move
app/dist to dist at the studio root, then verify SOURCE.sha256 and
BUILD.sha256. With NumPy installed, run python run_studio.py with no
arguments for a CPU-only closure check; it does not open a browser.
