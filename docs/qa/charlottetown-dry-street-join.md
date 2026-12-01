# A local dry-ground image join on the Charlottetown low pass

A straight break between the two existing close-flight aerial tiles also
crossed a patch of dry ground near the waterfront. Standard now reconciles
the colour across roughly 35 metres of that line. It does not edit either
original image, change elevations or alter any roads, sidewalks, buildings,
parking, water, collisions or flight controls. The existing line still
shows beyond the treated stretch.

[Matched Chase view, native pixels](charlottetown-dry-street-join-comparison.png)

This uses a narrow blend, only within half a source texel of the signed
edge and only on the locally validated dry support. Both original image
ranges must be ready. Missing or evicted material leaves the splice
neutral; the ordinary terrain can still draw with only one donor.

The same-camera comparison checked opaque pixels, exact restoration,
unchanged road, sidewalk, parking and adjacent building owners, and no
pixel changes outside the projected local envelope. A separate clean
Standard flight exercised the paired source at two real Chase stations;
one more clean flight withheld only the western original range to check
that the little blend fails closed without stopping departure.
