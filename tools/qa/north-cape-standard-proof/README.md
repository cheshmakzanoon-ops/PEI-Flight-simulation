# North Cape ordinary lighthouse replay

The shoreline, flight surface, date, light direction and safe flight inputs
stay untouched. The report describes one exact round of the bounded camera
pair and controls; it is neither an FPS test nor a modern ground survey.

Dependencies: project-locked Node/Three, Python Playwright, NumPy, Pillow,
and a Chromium with the software WebGL2/SwiftShader four-sample configuration.
Keep the outputs outside the checkout. From the root of this project:

    npm ci
    npm run build
    python tools/qa/north-cape-standard-proof/check-dispatch.py \
      --dist dist --chromium /path/to/chromium --out /tmp/pei-north-dispatch
    python tools/qa/north-cape-standard-proof/check-native-roles.py \
      --checkout . --deps node_modules --chromium /path/to/chromium \
      --out /tmp/pei-north-native
    python tools/qa/north-cape-standard-proof/score-native-roles.py \
      tools/qa/north-cape-standard-proof/stock-seat-v2.json /tmp/pei-north-native

The browser replay copies source files and compiles a disposable build. It
adds an observer before the product records its native renderer delegate;
none of the proof code is compiled into the normal player. It keeps real
trusted Begin, default aircraft and camera motion. The same finished frame
is compared against stock, signed body/glass substitutions and both restores.
Only the separately marked proof scene contains an artificial opaque blocker.

Run the native role checker with `--fault ground` for the single-frame
bit-identical ground-buffer replacement. Run `check-native-warm-programs.py`
with the same options and `--fault point` to pin the warm r187 WebGL
handles and test an incompatible zero-intensity light. These options do not
change the eligible camera windows, flight inputs or source materials. See
[the Standard lighthouse documentation](../../../docs/qa/north-cape-lighthouse-preview.md)
for the player-facing scope.
