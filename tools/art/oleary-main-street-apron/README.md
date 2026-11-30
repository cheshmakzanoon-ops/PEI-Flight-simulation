# O’Leary | Asphalt apron edge study

One existing paved apron received a restrained color-only edge study.
It uses the existing clipped shape of the mapped asphalt lot
way/362800487 from the repository’s [OpenStreetMap-derived parking pack](../../../data/odbl/parking-surfaces).
No extra curb, shoulder, striping, building, geometry or physical grade was
made. The surface condition and mineral warmth are illustration, not a
current survey or owner photograph.

[Earlier 1× pair](early-matched-1x.png) · [Later 1× pair](later-matched-1x.png)

The left is original and the right is the study. Both are from the ordinary
O’Leary railway-station pass in 1200 × 760 DPR 1 Chase at two natural advancing
points. Each pair repeated the same physical shot, with identical original
material on the surrounding lots and roads, building shapes, input, and
scene. The independent scope check found exact restoration and no escape
outside the old lot; shared continuous inboard color response was 24 m.
It is faint from the earlier view. By itself it does not make the block
look less generic.

The archived element is a detached material study, **not in the released
simulator**. Read [the signed visual evidence](optical-verification.json)
before considering normal-player integration. The exact 0.35–2.2 m
inboard mask uses only eight edges of the existing signed polygon and
leaves the original feathered alpha coverage unchanged. The general surface
study is not active in these comparisons.

To check the detached source with the repository’s pinned dependencies:

    sha256sum -c SHA256SUMS
    node --experimental-strip-types --no-warnings test-inner-edge.mjs ../../..

This verifies source composition against existing parking material. It
does not replay the live camera or change the app.
