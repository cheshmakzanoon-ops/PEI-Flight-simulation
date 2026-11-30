# Kensington | Two-size in-flight preview test

A separate Dispatch button now begins directly in the Scenery camera with
the detailed building. The ordinary Begin path keeps stock art. The prototype
checks the original terrain under the building rather than measuring a
detached studio plate. It does not alter the terrain, apron, or collisions.

- 1200×760: [original](evidence/1200/source.png) /
  [detailed](evidence/1200/finish.png) /
  [independent check](evidence/1200/independent.json)
- 1280×720: [original](evidence/1280/source.png) /
  [detailed](evidence/1280/finish.png) /
  [independent check](evidence/1280/independent.json)
- [Original ground and building fit](evidence/GROUND-SEAT.json)

Both cold 1× browser runs used the actual Dispatch button and same aircraft
simulation. The model stayed present during flight. The diagnostic renderer
restored the original frame exactly, including every pixel and the recorded
draw trace. The two active arms changed 13,890 and 12,356 RGB pixels respectively,
with none outside the finite projected building. Real V input left Scenery
and disabled the preview. Returning to Scenery was observed in the app
state only; these two runs did not prove a separate advancing native reentry.
The screenshot evidence concerns one building, not the rest of the block.

The [pilot patch](replay/pilot.patch) applies to
`4e49fe58329cb704b9d1f7152cabea4e0ea62c84`. It is archived under tools rather
than silently changing the default build. Use the [same local build recipe](../flight-pilot/)
with the new patch and base to reproduce the pilot. On the opt-in route,
choose **Begin with detailed building · Scenery view**. This revision is
separate from the earlier downloadable playtest.
