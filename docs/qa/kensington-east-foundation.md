# East Kensington: foundation shadows

On the existing **Kensington · measured gables pass**, this change gives three already-mapped buildings shaded contact with the original terrain. The warm, dry pad between the buildings and the paved road remains the same shape and material. Near the footing, reduced sky light makes a softer contact shadow. A second, directional channel carries the sun shadow farther out. Both fade back into the existing ground lighting in the wider aerial view. No new pavement, walkway, wall, roof, grade, or collision was added.

The shading uses one compact 104 × 214, two-channel field at 0.5 m per texel. It comes from the virtual building outlines and verified terrain. It is not an aerial photo or a claim about current landscaping. Areas outside the bounded field keep the original light formula. The weathered East Kensington pavement remains a separate treatment on the same road; the three unmodified façade bodies keep their original draw.

Use Standard and Chase on the existing departure. A missing or late optional lighting module leaves the original ground active; it does not disable the already published East pavement. On the route the renderer replaces a material for the same terrain draw, not the geometry; flight contact and airfield behavior do not change.

## Matched low-flight views

1. [First matched view, unscaled](kensington-east-foundation-1.webp)
2. [Second matched view, unscaled](kensington-east-foundation-2.webp)

Both comparisons use an advancing, unsteered Standard Chase flight at
1200 × 760 CSS pixels and 1× pixel density. Each image pair uses the same
flight frame and camera. The combined shadow changed at least five RGB
levels on 1,359 and 2,704 fully covered terrain pixels. Separate test
renders distinguished the softer contact shadow from direct sun shading.
No changed pixel touched the heads-up display or fell outside the
projected support of the original terrain and the lighting field. These
are visual checks for this departure, not a performance benchmark.

A separate ordinary-flight test physically rendered the shadows and the
released pavement together. A test with just the lighting module
unavailable left the original ground active on the same pass and retained the
released pavement. The comparison markers are not in the player.
