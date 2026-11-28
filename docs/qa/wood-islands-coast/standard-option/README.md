# Wood Islands | Standard renderer, one-cell shore join

The narrow white seam in the original bank (left) is visible sky, not foam. The right side is the actual opt-in renderer, captured in the **same animation frame**. Both are unscaled crops of the original pixels. Look near the short bend in the shoreline; this is a small correction, not a replacement landscape.

![Stock bank at left and unchanged-camera optional shore join at right](paired-wood-bank-1x.png)

At **280.677 m** from launch, 589 of 638 old sky samples became bank (92.3%). 49 remained; full-sky pixels fell from 149 to 0. Exactly 168 RGB pixels changed. Every one was inside the actual projected underlay. Native visible terrain, old bank and water sample counts, plus alpha and the exterior, remained unchanged. The coverage is four samples per screen pixel, so pixel and sample counts are not interchangeable.

- The normal Dispatch route with the option off made **zero requests for the shore runtime**. With the explicit option it loaded one deferred module. The tested alternate viewport, although explicitly opted in and therefore requesting the module, drew stock. The separate ordinary smoke's saved compositor shot recorded `stock-compatible-render` after pausing; it is not the same-pose proof above.
- The positive paired control used the original real product program and its 192 packed positions, with the non-diagnostic guard observed at 1. There was no replacement scene, clock, or camera. The old four linked programs were independently matched to the [preceding controlled study](../closure-study.md). All 11 relevant actual blended queries returned zero.
- At **329.636 m** the entire patch lay beyond a clip plane and the unmarked product image matched stock. At **643.785 m** the entire patch lay behind the eye: all 22 source, probe and restore images matched. Old marker paints elsewhere in the second control are not mislabeled as identical.
- Across 179 genuinely presented neutral flight frames (4.50–686.02 m; the three locked controls are not counted twice), 0 possibly in-view frames between confirmed submits had no native product draw. [Inspect the actual submit intervals and frustum caveat](continuity.json). No FPS estimate, unknown camera angle, unrelated hardware, or other PEI coast is certified by the observation.

[Raw evidence hashes and measurements](paired-summary.json) distinguish the uninstrumented cold route from its paired test. The fixed plan traces 32 small intervals in one cell of the existing cover atlas. It changes neither the old shoreline classification nor terrain, aircraft contact, or water depths. The coarse underlying bank geometry and textures still need separate work.

## Rechecking retained raw inputs

Given the retained raw capture (receipt SHA-256 **30e4322aec7c56cbf44b4ed7c808de0236c703dde14125a11e69a07f23f1c10d**) and the original optical plan and scorer in the parent directory:

```sh
python3 verify-gpu-receipt.py /path/to/native-paired/receipt.json
python3 verify-old-programs.py /path/to/native-paired/receipt.json old-programs-prelock.json
python3 verify-continuity.py /path/to/native-paired/receipt.json
python3 ../score-wood-underlay.py /path/to/native-paired/receipt.json ../closure-prelock.json /new/score-dir
```

The last command requires NumPy, Pillow, and a fresh output directory. It hashes each original raw file, recovers native per-pixel sample counts, recomputes clip bounds from linked stock transforms and actual position bytes, and regenerates the 1× comparison. The compact committed record is not a renamed earlier study or a self-contained substitute for the raw buffers.
