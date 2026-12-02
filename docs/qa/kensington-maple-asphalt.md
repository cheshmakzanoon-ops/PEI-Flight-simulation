# Maple Lane: weathered asphalt

The asphalt between the ends of the mapped Maple Lane segment has a less uniform mineral surface. Darker binder, lighter exposed stone and a restrained dry edge replace some of the old repeated wheel shading. The finish fades back to the original pavement before both ends. It does not add road markings, cracks, sidewalks, intersections or geometry.

Open the [Kensington · Maple Lane pass](kensington-maple-frontage.md) with `?departure=kensington-maple-low` in Standard Chase at 1200 × 760 CSS pixels, 1×. The road is optional; the old pavement stays in place if its finish is unavailable. The three previously modeled house fronts are separate from the road.

## Matched views

![First unscaled comparison: original and weathered Maple Lane asphalt](kensington-maple-asphalt-1.webp)

![Second unscaled comparison: original and weathered Maple Lane asphalt](kensington-maple-asphalt-2.webp)

The private before-and-after comparison reused the same two unsteered flight poses. At the two poses, 3,062 and 5,501 fully covered road pixels changed by at least four RGB codes. No changes escaped the bound road or reached the interface. Restoring the original material in the comparison restored the buffer exactly. The same comparison made no changes to the existing building and ground draws. The weathered finish uses the original road triangles and adds no road draw.

A separate normal flight loaded the shipping finish with no diagnostic shaders, and an intentionally missing road module retained the original pavement while both passes kept the published building detail. These are local rendering and fallback checks, not hardware performance measurements or an assessment of the rest of the town.

The mapped ribbon, including its grade and width, comes from the project's pinned [National Road Network](road-surface-types.md) processing. The weathering is authored for this simulator, not measured from these physical roads. No imagery, street paint, private parcels or exact current pavement conditions were inferred from the source. This pass does not change other streets or the underlying terrain.
