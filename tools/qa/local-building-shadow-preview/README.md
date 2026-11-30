# Local building shadows in Dispatch

![The optional control and the same active preview during a real Chase flight](player-views.webp)

Choose a low town departure, open **Optional scenery studies**, and select
**Preview shadows**. This is the existing local building shadow mode, now
available without editing the URL. It is an alternate profile: some
usual scenery layers are off. In Dispatch, select **Turn off** to return
to the original profile. The old manual `?buildingShadows` links retain
their behavior.

## Ordinary compiled player verification

The player was served at its normal project path. At
**Charlottetown · northern rooftops**, the actual keyboard activation
reloaded the same departure and preserved the URL fragment. The selected
briefing identified the original roof shapes rather than promising the
separate measured roof study. In software Chromium the active Dispatch
preview registered three depth updates; during an ordinary Chase flight
advancing approximately 124 m it registered a further refresh. The last
moving refresh used five depth draws and 39,527 depth triangles. The
player paused, returned to Dispatch, and restored the same departure.
After disabling the preview, the recorded Standard diagnostics were
identical to the initial Standard diagnostics. Screenshot bytes were
not used to compare one profile to the other.
The valued legacy link also cast live shadows. A 390 × 760 mobile
conflict screen preserved the explicitly requested field study and kept
the new preview off. [Real player receipt](verified-player.json).

The [same-scene optical proof](../local-shadow-control-proof/) isolates
cast on vs off separately. This control is not a hardware FPS benchmark,
a new simulation mode, or evidence of exact real-world buildings. No new
texture, model, scenery stream, or simulated flight surface is added.

Run the ordinary player check from a built, uninstrumented distribution:

```sh
python tools/qa/local-building-shadow-preview/player.py --dist dist \
  --chromium /path/to/chromium --out /tmp/pei-shadow-player \
  --flag localBuildingShadows --probe-conflicts
```
