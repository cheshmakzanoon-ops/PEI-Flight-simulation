# Elmira track-facing siding: no player change

![Unscaled stock and test crops: original on the left, detached paint on the right; early view above, later view below](paint-native.webp)

The original timber-colour experiment is **not installed**. It softens part of the upper wall but does not reproduce the characteristic lower boards and belt rail shown in the [Canadian Register’s photographs](https://www.historicplaces.ca/en/rep-reg/image-image.aspx?id=4604). Both crops are from the normal same-scene Chase comparisons at native scale. No archived photograph was used as a texture.

| Actual flight view | Fully visible eligible paint pixels | Changed by more than two RGB codes | Predeclared minimum |
| --- | ---: | ---: | ---: |
| 0.189 sim seconds | 147 | 145 | 160 |
| 1.411 sim seconds | 344 | 338 | 250 |

Both views kept the already installed measured roof, aircraft, original geometry, all original alpha, and the existing window, reveal, sill and mullion roles. All changed RGB was within the independent projection of the same three old trackward lower-body triangles and the narrower native paint mask. Turning the paint off restored the exact original framebuffer. But the first view failed the required readable footprint, and the lower joinery is still not resolved at this flight scale. No strength, material visibility or route were adjusted after seeing the result.

The older program placed the approximate wall at the footprint used to fit the roof envelope, not at a measured wall line. The current triangle rim does not provide the photographed projecting eave. Bolting a decorative bracket to that rim would require invented depth and would not fix the reference mismatch. No roof, wall placement, contact, flying conditions or map assets changed.

[Registered procedure](../../../tools/qa/elmira-siding/paint/PROSPECTIVE.md) · [Recorded first refusal](paint-result.json) · [Independent frame replay](paint-independent.json) · [Original wall](README.md)

A later [two-photo wall-line study](../../../tools/geodata/elmira-station/photo-inset/) confirmed the photographed overhang but could not recover its metric setback. The measured roof was held fixed, and no wall or site geometry was pushed into the game.

A later [detached Three.js model comparison](../../../tools/art/elmira-inset-studio/) shows two explicitly interpretive wall inset choices beneath the unchanged measured roof, without adding either to the flight scene.
