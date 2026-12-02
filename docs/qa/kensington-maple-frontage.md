# Maple Lane, Kensington

Three existing building fronts now have nine modeled window recesses. The widths and grouping differ from one front to the next. The 24 cm inboard sills, jambs and opaque window backs sit inside the original walls. Weathering follows the simulator’s existing ground at the foot of each wall. The finishes are original art, not a survey of actual doors, windows, colors, or businesses.

The façade pass preserves the original rooflines, wall outlines, opposite building, terrain and flight model. The separate [Maple Lane asphalt pass](kensington-maple-asphalt.md) changes only the pavement finish, not its shape, width or grade. There are no new driveways, sidewalks, curbs or road markings.

## Finding the pass

Open the simulator with `?departure=kensington-maple-low`. The **Kensington · Maple Lane pass** starts northwest of town, 53 m above the starting surface, facing southeast. This is virtual sightseeing, not a navigation route. The façade material is scoped to the existing Standard Chase view at a 1200 × 760 CSS-pixel viewport, 1×. On an unsupported view, or if the optional art is not ready at **Begin flight**, the original scenery remains.

## Comparison

![First matched simulator view: original fronts and reconstructed fronts](kensington-maple-match-1.webp)

![Second matched simulator view: original fronts and reconstructed fronts](kensington-maple-match-2.webp)

Both images are unscaled crops of the simulator’s default buffer. In the private comparison, the same moving Chase camera drew the original, a same-pigment flat control and the physical recesses. At both views, all three recessed fronts differed from the flat control at their signed window openings. The original view returned byte-for-byte on restore. This comparison added 410 triangles to the original building draw and did not change the road or ground. It makes no claim about hardware frame rate or the rest of Kensington.

The footprint source is the project’s existing [Natural Resources Canada airborne building atlas](residential-envelopes.md). Road reference uses the [Statistics Canada National Road Network](road-surface-types.md), with no change to the source road data. No street imagery is included.

The nearby [stepped frontage](kensington-folded-frontage.md) adds six deeper window groups as a separate optional upgrade.

The separate [foundation shadows](kensington-maple-ground-light.md) tie the buildings to the original terrain without changing its shape.
