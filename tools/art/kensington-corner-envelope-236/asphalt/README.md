# Kensington | Matte asphalt study

The same road surface now reads as cool, matte asphalt rather than flat brown.
Fine stone grain fades at distance, and low-contrast patches break up the
surface without adding painted lines. The derived material uses the existing
paved-road class and exactly the same 54-triangle seated road.

- Street: [original material](evidence/street-original.png) /
  [matte asphalt](evidence/street-active.png)
- Edge: [original material](evidence/edge-original.png) /
  [matte asphalt](evidence/edge-active.png)
- [Native render receipt](evidence/NATIVE-RECEIPT.json) /
  [Pixel check](evidence/SCORE.json)

All three fixed, 1× views retain the original terrain and building pixels
outside the road. The neutral shader exactly replays the old pixels; the
active shader adds no draw. These are detached comparisons. The road still
needs a naturally varied verge and a transition into the rest of the street.
Nothing here changes the playable map, ground physics, or real road grade.

## Rebuild the studio

From this folder after installing the repository's pinned dependencies:

```sh
cd studio
python3 ../../studio/restore-model.py --out public/models/broadway-236-corner.glb
sha256sum -c SOURCE.sha256
../../../../../node_modules/.bin/tsc --noEmit
node --no-warnings --experimental-transform-types --test asphalt.test.mjs
../../../../../node_modules/.bin/vite build
sha256sum -c BUILD.sha256
```

Use a static loopback server and the documented studio lens parameters. The
capture receipt retains hashes for all 21 original framebuffer readbacks;
the browser run and compressed diagnostic readbacks are not bundled here.
