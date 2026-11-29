# Elmira optional monitor: reproduction
The original studio and in-game map are untouched; these tools are a local motionless visual test of the optional artist finish. At the repository's matching checkout, install the normal locked dependencies. To test the actual viewer separately, run the usual Vite build with `monitor-study` as root and `--base ./`, serve the created files on a loopback port and set `PEI_CHROME` to Chromium. Run `python3 viewer-toggle.py PORT NEW_OUTPUT`. The optional third positional argument is the raw previously verified 1120×700 viewport controls, if available, for exact cross-label checking. No geometry is edited to obtain the button comparison.

For the instrumented optical comparison create an empty external folder. Copy the original parent's complete `src` into both `src` and `model-source`, and its `vendor`, `index.html`, `package.json` and `tsconfig.json` into the new folder. Link the original locked `node_modules`. In that isolated folder:
- Copy `observer.ts` to `src/studio.ts`, `original-monitor.ts` to `src/monitor.ts`; copy `NATIVE-MONITOR.md`, `DRAFT-LOCK.md` and `score-monitor.py` beside the copied HTML.
- Verify `FROZEN.sha256`, run the exact TypeScript check and Vite build and serve that temporary build with a loopback static server.
- Run `python3 -B score-monitor.py PORT RAW` from the isolated folder, using the same local browser. Compare exact guard status and scope, not a different platform's pixels across runs.

No raw photography, generated raw PNG set or live gameplay source is shipped here. The one lossless plate shows native crops for reading; the optical score processed the whole canvases.
