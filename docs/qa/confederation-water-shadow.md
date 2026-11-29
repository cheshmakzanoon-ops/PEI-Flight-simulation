# Confederation Bridge: the shadow on the strait

Choose **Confederation Bridge** from Dispatch and stay in **Chase**. The
bridge’s deck and supported structure cast a continuous shadow across the
water in the normal daylight scene. The shade is derived from the actual
game geometry, including the recently [measured eastern roadway
profile](confederation-east-grade.md), not painted onto a map or a photograph.

The directional light already used by the simulator determines the throw.
The baked coverage projects the deck, girders, barriers, shafts and shields
above the existing sea plane. The receiver reduces direct sunlight and
a bounded part of the water colour while retaining the original moving
ripples, sky reflection and nearshore foam. The fixed daylight scene has
no dynamic sun or engineering clearance model implied by this artwork.

![Original and shaded water from a fixed low camera, then two matched ordinary Chase pairs](confederation-water-shadow.webp)

## What remains unchanged

- The original ocean shader and water depth draw are unchanged. The effect
  follows that draw immediately on the original water depth, writes no new
  depth, and keeps every later opaque or transparent producer in place.
- The receiver uses 24 original triangles with 72 indices. It reuses the
  ocean's original position/UV arrays. There is only one added draw in the
  qualified view; it comes from one local 17,335-byte compressed, 2 MiB decoded
  coverage map. The complete Three.js source can [rebake that exact asset](../../tools/geodata/confederation-water-shadow/README.md).
- The Borden shoreline and Wood Islands water closures take priority. The
  original silhouette and gameplay terrain contact, coast, camera, hull, and
  flight controls are not modified. Unknown ocean shaders, GPU profiles or
  unusual rendering scopes fall back to the original.
- The coverage texture is restricted to close Standard Chase views of the
  bridge. Not every GPU has the tested 4× multisample and texture-size support.
  The shadow is visual only, not navigation or marine clearance information.

The [repeatable native capture](../../tools/qa/confederation-water-shadow/README.md)
compares the actual Standard departure, the original ocean and a fixed lower
angle. It includes an independent original-ocean mask, exact same-tick stock
recovery, and a deliberate equal-depth occluder, rather than just an image of the effect
in isolation. In two actual Chase views **81.48 m apart**, 6,031 and 6,265 pixels changed.
The fixed lower diagnostic changed 19,441 pixels. In all three views, every
change was inside the independently marked original water and shadow, alpha
was unchanged, and the renderer’s original draw order was preserved. The
close opaque blocker covered 17,466 pixels that would otherwise have changed;
zero of them did. A separate later translucent layer retained its attenuation.
Restoring the original water replayed its pixels exactly, including after
an injected test failure. Geometry and pixels describe these views, not
all hardware or a frame-rate guarantee.
