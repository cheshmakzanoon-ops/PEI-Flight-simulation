# Maple Lane: recessed windows on the stepped frontage

An existing building set back from Maple Lane has two wall planes that turn around a shallow step. Both planes now have recessed groups of glazed lights, with different spacing on the two wings. The wider lower groups and the smaller upper windows break up the old repeating grid. The deepest opaque window backs sit 44 cm inside the original walls. The roof, the footprint, the short return at the step and the other façades remain unchanged.

The envelope comes from the project's [original building inventory](residential-envelopes.md). The windows, finish and trim are original scenery art, not measured features of the actual building. There is no inferred door, sign, driveway, landscaping or change to its listed use.

## See it in the simulator

Open the [Kensington · Maple Lane pass](kensington-maple-frontage.md) at `?departure=kensington-maple-low` in Standard Chase, 1200 × 760 CSS pixels at 1×. The separate [asphalt finish](kensington-maple-asphalt.md) and the three prior house fronts stay present when their own assets are available, even if these additional windows cannot load.

![First matched in-flight view, original frontage versus recessed windows](kensington-folded-frontage-1.webp)

![Second matched in-flight view, original frontage versus recessed windows](kensington-folded-frontage-2.webp)

At the two unscaled simulator views above, the physical openings differed from a flat control with the same finish by 264 and 468 pixels on the two wings in the first view, and 372 and 659 in the second, at a five-code RGB threshold. The current road, ground and surrounding geometry stayed the same. Restoring the original façade returned the matching view byte for byte.

The windows add 324 triangles to the existing building draw, without a new draw. A separate marker-free normal flight used the new panes; when the companion data was deliberately unavailable, the same departure preserved the earlier house detail and weathered road. This is a local scenery check, not a frame-rate claim or a survey of the rest of Kensington.
