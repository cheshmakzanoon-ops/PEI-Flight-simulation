# Kensington | First in-flight building comparison

The authored Broadway corner block replaced its stock window-grid model during
a **private test of the actual simulator**. This is one low Scenery pass, not the
detached art studio and not a release. The surrounding buildings, vegetation,
roads and terrain are still the stock scenery.

- [Same-frame building detail](evidence/matched-detail.png)
- [Original frame, 1200×760](evidence/source.png) /
  [authored frame, same camera](evidence/finish.png)
- [Actual flight and WebGL receipt](evidence/NATIVE-PILOT.json) /
  [independent optics and draw check](evidence/NATIVE-236-PILOT-RAW-INDEPENDENT.json)

The pilot reached the frame 186.9 m into an ordinary simulated flight after
starting from Dispatch. All 13 authored parts drew in the same frame. The
original building was removed without losing any other draw from its tile.
Exactly 7,256 pixels changed, all within the projected building; no alpha
changed. The original flat roofline and wing layout stay the same. Smaller
recessed windows and an unequal street-level rhythm replace the repeating grid.
Glazing, base shadow, and the neighboring houses and streets still need work.
The change did not move terrain or change flight controls or collisions.

## Reproduce in a disposable checkout

The [pilot patch](replay/pilot.patch) applies to the verified source at
`f421eb97c08f613c7c8aa3f19b9b9bcdfacd018a`. It is kept outside the live
source and is not run by normal builds. Do not apply it to a working checkout
with uncommitted changes.

```sh
BASE=f421eb97c08f613c7c8aa3f19b9b9bcdfacd018a
PATCH="$PWD/tools/art/kensington-corner-envelope-236/flight-pilot/replay/pilot.patch"
git worktree add --detach ../pei-kensington-pilot "$BASE"
cd ../pei-kensington-pilot
git apply --check --whitespace=nowarn "$PATCH"
git apply --whitespace=nowarn "$PATCH"
mkdir -p public/pilot
python3 tools/art/kensington-corner-envelope-236/flight-lod/restore-model.py \
  --out public/pilot/broadway-236-corner-flight-lod1.glb
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

Use the local preview address with
`?departure=kensington-broadway-low&kensingtonEnvelope=1&sceneryObserver`.
Wait for the Kensington Ready message, select **Begin flight**, and press **V**
three times to reach **Scenery**. The same route with `kensingtonEnvelope=0`
keeps the stock building. Only the 1200×760, 1× comparison was verified.
This recipe builds a test copy, not a general release or a performance claim.
