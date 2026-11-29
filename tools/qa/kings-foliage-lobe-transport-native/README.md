# Data-only native upload witness
To regenerate the exact original source payload, audit the archived native transcript, rebuild the unchanged hardware fixture offline, and print its working folder:

```sh
python3 tools/qa/kings-foliage-lobe-transport-native/prepare.py --out /path/to/new/working/folder
```

Requires the existing repository dependencies, Node 24 plus Python/NumPy/SciPy/Pillow. The command refuses an existing output directory, touches no application files, never starts Chromium, and needs no network. It reconstructs (not remeasures) the recorded source/mode signatures and verifies the exact compiled bundle. The historical raw buffers are not published; with original or freshly recorded eight full captures, `python3 oracle.py raw` in the new working folder directly checks each individual native word.

To run a **new** separate non-optical native check after coordinating the project’s sole graphics slot, use a verified actual local Chromium/headless-shell in `PEI_CHROME` (a shell wrapper with a missing binary is not one), serve only `public/` on loopback, and in that folder run `python3 capture.py PORT`, followed by `python3 oracle.py raw`. Playwright is needed only for this opt-in fresh measurement. Do not use a signed-in browser or running game renderer. Chromedriver/mobile/hardware changes should be reported separately, not treated as the archived measurement. No PNG, display, texture filtering or art verdict belongs in this witness.
