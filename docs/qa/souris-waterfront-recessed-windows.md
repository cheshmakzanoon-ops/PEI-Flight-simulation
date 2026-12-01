# Recessed windows on two Souris waterfront buildings

The original walls printed a repeating window pattern across both envelopes.
This pass replaces that treatment on two existing façades with 16 modeled
openings. Short returns, recessed backing, and separately shaded glazing give
the windows depth without altering the building outlines or the surrounding
street. The measured part is the original project geometry, not the window
style: the openings and finish are original illustrative art, not a building
survey, business identification, or a reconstruction of a specific photograph.

## Where to see the change

Use the existing `?departure=souris-waterfront-pass` bookmark in Standard
scenery, with the Chase camera at 1080 × 700 CSS pixels and a device-pixel
ratio of 1. The enhancement is optional and must finish loading before
Begin flight. It does not delay departure. The bare departure menu and
other combinations continue to use their existing scenery. The separate
already-authored harbour wall, roofs, terrain, street and flight model
are unchanged.

## Verification

- Two same-camera comparisons in the game isolated the deeper window
  treatment from the same material without apertures. Original and
  repeat frames were bit-identical. The largest connected changed
  regions covered 648/729 pixels and 2,207/1,710 pixels on the two
  façades; the aperture treatment still differed from the pigment-only
  control by 176/195 and 345/244 pixels at the locked threshold.
- A separate ordinary build, without any comparison modes, submitted the
  normal artwork on both real flight samples. The existing indexed
  façade grew from 34,197 to 34,677 words with its original prefix intact.
  The 28,816-byte optional file was fetched once. No original road or
  terrain replacement was involved.
- A real flight test with the optional file returning an empty HTTP 404
  used the same original 34,197-index wall and its separate companion
  on both samples. The game did not link the optional façade program,
  and the original road and terrain stayed in use.
- The checked build passed the full test suite (1,318 tests) and the
  TypeScript/Vite build. The visual checks used software WebGL at a fixed
  raster; they do not establish real-device frame rate or a general
  photorealism claim.
