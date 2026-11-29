# Montague old-sky control failure: final HOLD

**One consumed native attempt, not a sky qualification.** The genuine,
unchanged Standard flight reached the first fixed interval at 323.290 m
and 6.266667 s. The observer wrote all 13 first-window images, but stopped
before persisting a complete native pose, draw/provenance record, or valid
second window. Nothing was mounted or altered in the player.
The [sealed receipt](consumed-first-cut-receipt.json) has the 13 native image
and byte hashes; the full preserved capture is not redistributed here.

[Independent whole-frame byte comparison](native-hold-forensics.json)
finds that old, neutral, both actual framebuffer-clear controls, and
restored were already **identical across all RGBA bytes**. The recorder
mistakenly selected the old land marker at array index 6 in place of the
first actual clear control at index 4. The intentionally marked land
comparison must not equal the unmarked stock image.

The [read-only named control function](named-controls.ts) fixes that
source error for future unrelated tests. It is not wired to the app or
browser, and does not create a retest permit or recovered camera, depth,
or geometry data. The original first-window frames are consumed; this
comparison error is **not** a measured sky capacity, permission to retry
the same profile, or evidence for the riverbank patch.

Replay the independent named-arm regressions without any browser:

```sh
node --experimental-strip-types --test named-control.test.mjs
```

When the exact preserved native archive is locally available, set
`PEI_ORIGINAL_HOLD` to its directory to include the optional original
raw byte regression. `inspect-native-hold.py` separately rebuilds the
forensic table from that intact directory and is alpha as well as RGB
exact. It never grades visible sky or starts a renderer.
