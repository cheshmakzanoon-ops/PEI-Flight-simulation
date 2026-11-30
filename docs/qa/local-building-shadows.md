# Optional terrain, road and building shadows

In Dispatch, open **Optional scenery studies → Local building shadows**
and select **Preview shadows**. This reloads the simulator with the same
departure. **Turn off** reloads the original profile. Try a low flight
like **Charlottetown waterfront · low pass** to see nearby buildings cast
shadows onto the ground and paving.

This is an **alternate Standard-based preview**, not an add-on to other
studies. It skips some of the usual ground, coast, tree and landmark
effects and adds GPU work. It is offered only for departures shared
by both profiles and with no other scenery options. Apply or undo pending
study changes first; while in the preview, turn it off before changing
other scenery settings. No existing settings are removed by the control.

Bookmarks created by this control use `localBuildingShadows` (for example,
`?departure=harbour-low&localBuildingShadows`). The original
`?buildingShadows` link, including its existing combinations and values,
still works as before and is not edited by the new control. The preview
does not load additional scenery assets or request data from the player.

![Matched views over Charlottetown and Summerside with building shadows off and on, including a close-up of shadow crossing paving](local-building-shadows-comparison.webp)

The fixed daylight uses a local light-space depth pass over the same
streamed building triangles visible in the simulator. The field is
about 740 m wide and follows the aircraft in stable texel increments.
Terrain, paving and untreated nearby roofs and walls can receive the
same shade. Water and sky stay independent. The [surveyed Souris
shell](souris-daylight.md) keeps its own exact local material and does
not cast a second time. No new shadows are added to aircraft or
vegetation by this feature.

The depth comparison interpolates the receiver plane at each sampled
light texel, not just at the shaded pixel centre. This distinction
matters: an earlier prototype incorrectly darkened 193,978 samples on
an entirely unoccluded simulated roof. The corrected test darkens
zero of those 324,000 samples. An exact sun-ray test with a known
occluder darkens all 11,356 unambiguous shadow-core pixels and none
of the 291,564 protected lit pixels.

## Runtime and limits

- The effect fades out between about 285 and 395 m above local ground.
  A missing or replaced set of streamed casters invalidates stale
  shade, rather than leaving silhouettes behind.
- In three matched local tests (Charlottetown, Summerside and Souris),
  the main draw and triangle counts were unchanged. A shadow refresh
  did up to 5 **additional depth draws** and submitted up to 41,564
  depth triangles. There are no depth refreshes in opt-out mode.
- The local 1,536² render target includes a 9 MiB RGBA8 colour plane
  plus a depth attachment (about 18 MiB combined at four bytes per
  depth pixel). Active receiver pixels can use nine texture taps.
  This is not a user-device performance claim.
- The matched tests verify actual ground, paving and wall responses,
  no unrelated sky changes, no stale shadows after tile eviction,
  and an unchanged 16,758-pixel Souris style-6 control. Integer
  light-texel snapping greatly reduces movement shimmer; coverage
  fades and raster edge cases mean a recenter is not bit-identical.
- This is fixed-sun, local building occlusion. It is not a complete
  scene-lighting simulation, exact real-world material, or a
  photorealism claim.

```sh
npm run check
python tools/qa/building-shadow-receivers.py --checkout . \
  --chromium /path/to/chromium --out /tmp/pei-building-shadows
```

The browser check temporarily adds controlled geometry and locks
paired views; it does not change the shipping simulator. It uses
Python Playwright, Pillow, NumPy and SciPy.

### Same-object caster changes

A streamed building mesh can keep the same identity while its submitted geometry,
index or draw range changes. Even when those objects stay the same, its uploaded
positions or façade-style attribute can change. Both streams feed the actual
depth shader, so rebinding an attribute or its interleaved backing buffer, or
uploading a new version, invalidates the cached map. If the refresh is still throttled, the old silhouette no longer
shades the scene. A stable owner still does not incur an extra depth draw.

A direct Three.js / Chromium SwiftShader test of the real depth pass read
2,735 covered depth texels for the stock caster and 1,034 for its replacement
on the **same** mesh. A zero-triangle draw range cleared the map, and restoring
stock reproduced the original depth bytes exactly. In a second test on the same
caster, editing and then rebinding its position attribute reduced the covered
texels from 2,735 to 1,653 and 1,129. Editing the style attribute cleared the
shadow for the excluded style; rebinding the original style restored the depth
map byte for byte. The prior cache left all 2,735 original texels in each of
these changed states. This fixes the optional preview, not Standard lighting
or actual device frame rate.

```sh
python tools/qa/building-shadow-caster-swap.py --checkout . \
  --chromium /path/to/chromium --out /tmp/pei-caster-swap.json
```
