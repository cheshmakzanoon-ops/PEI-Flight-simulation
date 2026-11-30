# Souris harbour | same-flight roof material comparison

This study adds quiet membrane weathering to **one** already-existing
flat roof with an unchanged outline. It keeps the older recessed-window
façade identical in both comparisons. The membrane, repairs and staining
are original illustration, not measurements of this building's roof.

- [Early unscaled crop](early-unaltered-1x-native.png)
- [Later unscaled crop](later-unaltered-1x-native.png)
- [Matched optical summary](optical-summary.json)

The original is on the left. The test material appears on the right.
Both pairs are from the same normal 1280 × 720 DPR 1 flight, captured in
separate repeated draws of the same world frame, not from a studio
camera. The original roof's four triangles, surrounding scene, wall actor
and exact underlying tile order are unchanged. The original and
neutral/restored RGBA matched exactly. A numerical mask found no changed
pixel outside the old roof projection. This does not make the rest of the
town photorealistic.

The [separate isolated WebGL result](isolated-webgl-link.json) confirms
the bound roof attribute and actual renderer linking on the recovered
shader (not a repeat whole-world test). Installing the shader on a normal
player flight still requires a separate release gate. This archive
does not change the shipped simulator.

## Offline source-seat replay

Copy this folder to a new empty working directory. With the app's pinned
Three.js dependencies available, extract the sibling
[harbour-wall source bank](../harbor-wall/) here; this creates a bank
directory. The PEI_PACK variable must point to the original
public world building bank from this repository.

    sha256sum -c SHA256SUMS
    node --experimental-strip-types --test fork.test.mjs

The replay confirms the complementary EBO and original source digest,
the exact four marked roof triangles, stable wall/stock material state
and rollback after a caller fault. It does not run a browser or a flight.
