# Wood Islands: a sky seam in the Standard renderer

The white sliver on the left image is sky leaking between two existing surfaces. The right image is the normal renderer with a render-only underlay for one source cell. Both are native-size crops from the **same animation frame**. No paint-over, enlarged detail, or different sun/camera position is involved.

![Left: original bank, including a bright fine seam. Right: the opted-in renderer fills most of that seam.](same-pose-standard-before-after-1x.png)

This records the **pre-lazy-loading V2 candidate**, not a public download or an instruction to switch on an experimental feature. The [earlier geometric study](../closure-study.md) had its own scene instrumentation and is not proof that the real renderer did the same thing.

## What actually changed

| Flight distance from Wood Islands launch | Observation |
| --- | --- |
| 278.989 m | Of 665 old sky samples, 608 became bank underlay and 57 remained. Exactly 175 color pixels changed, all inside the predeclared footprint. The old visible bank, land and water sample counts were identical, as was alpha. |
| 329.636 m | The complete source patch was already outside the left clip plane. The ordinary image and the two patch probes were byte-identical to the old image. Markers on other, still-visible objects are not expected to be identical. |
| 645.474 m | The complete patch was behind the camera. All 22 images, including the two unaltered product repeats and the old restore, were byte-identical. |

The positive control placed the **unchanged product shader** after sky and before older opaque objects. The renderer submitted the exact 192 audited positions with its guard uniform set to 1, without depth tests, depth writes or blending. Eleven queries on potentially intervening blended draws returned no samples in the candidate aperture. We verified both linked shader stages of the unchanged land, water, curtain and sky against independently pinned earlier native programs. Each pair used one pose and one simulation time, and the unprobed render was repeated before the old state was restored. See [structured measurements and hashes](native-paired-summary.json).

The ordinary uninstrumented V2 flight also mounted at the supported configuration; opt-out and a nonmatching viewport stayed on stock. Both captures used the actual local Dispatch start with Standard Chase camera, a 1200 × 760 drawing buffer at 1×, alpha8/D24 and four samples. This is a local render seam, **not surveyed coast, new terrain, a performance claim, or proof of island-wide photorealism**. The existing straight-edged banks and low-detail surfaces remain visible.

## Independent replay

The summary is not a substitute for the raw capture. Given the SHA-256-addressed raw capture directory (receipt hash `685a9cc4b38a06c144cb4a747bf10c0d1e873e53f7360aa2f7d91a18d5abb96d`), these checks validate the original results rather than trusting summary fields:

```sh
python3 verify-gpu-receipt.py /path/to/native-paired/receipt.json
python3 verify-old-linked-programs.py /path/to/native-paired/receipt.json old-linked-programs-prelock.json
python3 ../score-wood-underlay.py /path/to/native-paired/receipt.json ../closure-prelock.json /new/score-dir
```

The last command requires Pillow and NumPy and an output directory that does not yet exist. It hashes each input, reconstructs per-pixel multisample ownership, independently projects the actual uploaded stock transforms and source geometry, and redraws the crop directly from the two original unprobed RGBA captures.
