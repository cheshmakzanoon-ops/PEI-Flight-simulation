# North Cape lighthouse: grounding the tower in sunlight

This **detached art and renderer study** adds an authored simulated penumbra
to only the existing ground beneath the north-coast tower in a disposable
build. It does not install a runtime option or change Standard, aerial
textures, terrain, flight contact, the original tower and glazing, or the
weather. The shadow follows the scene's already simulated sun. It is not
a photometric or land survey.

![Stock lighthouse and the same actual Chase frame with the study shadow, at original pixel scale](native/original-scale-chase.webp)

The low-cost 3,785-byte packed field uses a finite sun-disc approximation
from the exact opaque 3D art. The single signed native receiver face 20151
has verified margins. The shader subtracts only original direct light,
retains ambient light and the original air/colour output, and takes four
filtered samples in the narrow receiver rectangle. No extra geometry or
scene draw is needed. The [offline source package](offline/) records the
original dry-field and projection checks before any renderer work.

## Actual neutral flight check

Using the [verified lighthouse source](../../../../docs/qa/north-cape-lighthouse-preview.md),
an actual **Begin flight** kept the offshore flight, controls and Chase
camera unchanged. The matched native 1,080×700, 1×, four-sample frames were
taken at the first 286, 407 and 610 m gates from the actual departure point.
One existing ground draw was substituted in registered arms using the same
geometry and shared original material inputs.

| Actual travel from spawn | Strong (>2-code) RGB changes | Signed receiver pixels |
|---|---:|---:|
| 290.202 m | 166 | 180 |
| 408.357 m | 953 | 1,006 |
| 612.415 m | 0 | 0 |

The nearer pose shows a small attached shadow, without a halo or bounding
rectangle. The untouched stock render and zero-strength substituted
program match; restores and repeat shades match byte for byte. Only the
signed receiver pixels changed, and the original alpha and draw/triangle
counts are unchanged. The independent replay also reconstructs the
receiver's closed screen-space support. These are local scene and
materials checks, not FPS, sun calibration or proof on other displays.
Wider viewports, continuous lower-altitude materials, fault and resize
lifecycle are not released by this work.

## Reproduce

From the repository root, with the project's installed Node dependencies,
Python Playwright, NumPy and Pillow, and Chromium with SwiftShader:

    python tools/art/north-cape-lighthouse/contact-light-study/native/check-native.py \
      --checkout . --deps node_modules --chromium /path/to/chromium \
      --study tools/art/north-cape-lighthouse/contact-light-study/offline \
      --out /tmp/pei-north-contact-proof
    python tools/art/north-cape-lighthouse/contact-light-study/native/score-native.py \
      /tmp/pei-north-contact-proof

See the [native receipt](native/native-receipt.json), [independent
signed replay](native/independent-receipt.json), and the pre-output offline
recipe in `offline/PRELOCK.md`. The source hashes in `offline/` stay
intact; full candidate frame buffers can be regenerated and are not
distributed.
