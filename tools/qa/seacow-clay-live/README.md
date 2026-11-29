# Replay a composed Seacow preview

This offline harness compares the normal player (with the explicit clay
option armed) against the exact original stock frame. Measurement-only
comparisons are installed in a detached directory, not in the shipping
renderer. It requires matching source hashes, Node and the project's
locked dependencies, plus Python with Playwright, Pillow and NumPy.

```sh
bash tools/qa/seacow-clay-live/prepare.sh /tmp/seacow-player-replay
cd /tmp/seacow-player-replay
python3 qa/serve.py --port 4832
# in another terminal in the detached directory, with Chromium:
PEI_CHROME=/path/to/chromium python3 qa/capture.py 4832
python3 qa/check-optional-optics.py live app/src/render/seacow-clay-preview/seacow-owner-local.json
```

The test selects the actual preview route, waits for the ready label,
and clicks Begin. It does not move the camera or the aircraft. It keeps
both raw moving frame pairs, both palettes and exact restoration. The
closed stock world-space faces are clipped and projected independently
of the live shader's two marker draws. Absolute frame timestamps and
CPU submit times describe the run, not end-user GPU frame times. The
archived initial pilot's scorer erratum explains the two different
luminance cohorts; the prescribed area and brightness limits did not
change. If the application changes incompatibly, this replay must fail
rather than silently measure another rollout.

## Software queue timing, not desktop FPS

Add `--software-timer` to the preparation command. Use the same local
server, then run `PEI_CHROME=/path/to/chromium python3 qa/timing.py 4832`
in the detached directory instead of the image capture command. It
alternates old/candidate draws at each established pose, waits for
asynchronous query availability, and fails closed on a disjoint or
unavailable timer. The [separate measurement scope](SOFTWARE-TIMING.md)
defines what the result can and cannot say. No timer code is in the
ordinary product.
