# Georgetown 1,280 × 720 native replay

These replays require the released Three.js checkout and its pinned Node dependencies, and a local Chromium/Playwright, NumPy and Pillow installation. They work in throwaway directories, not the repository or a deployed build.

```sh
t="$PWD/tools/qa/georgetown-wide-viewport"
python3 "$t/prepare.py" "$PWD/../fresh-optical" optical
python3 "$PWD/../fresh-optical/qa/serve.py" --port 4910
# In a second terminal with PEI_CHROME set to the local browser:
python3 "$PWD/../fresh-optical/qa/capture.py" 4910 "$PWD/../fresh-optical/raw"
python3 "$t/independent-native.py" "$PWD/../fresh-optical/raw" "$PWD/../fresh-optical" 1280x720
```

For the real product controls build a separate new directory using the `product` option. Start its server on another local port, then run `viewport-controls.py PORT /new/output`. That build has no optical observer. Controlled monitor/viewport changes test rejection only and are never used to obtain the two scenery frames.

The two [predeclared views](LOCK.md) retain the ordinary departure and natural camera. Neither character of the woodland nor the original thresholds were adjusted for the new aspect. The `PLAYER` and `OPTICS` manifests authenticate separate builds. Minor browser scheduling can change the first qualified tick; no extra pose or post hoc window is permitted.
