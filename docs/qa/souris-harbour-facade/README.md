# Souris waterfront | Harbour-facing wall

The ordinary **Souris · waterfront pass** can use an authored front wall on one
existing waterfront building. The former repeated flat windows are replaced by
modeled recessed windows in two distinct patterns, with an opaque ribbed casing.
The other walls, nearby buildings, terrain, road material and controls stay
unchanged. The appearance is an illustrative fit to the dated building footprint,
not a current storefront or window survey.

At **1280 × 720** only, independent optional preparation can add the
[flat roof finish](../../../tools/art/souris-ordinary-envelope-50/roof-finish/)
to the same building. The outline and all four underlying roof triangles stay
unchanged. The ordinary Begin Flight button does not wait for the finish:
a flight begun with only the wall ready retains the original roof, even if the roof
finish arrives later. At 1080 × 700 the optional roof module is not requested.
The [normal flight activation record](roof-retail-verification.json) covers
these three cases and records the view-change return to the original building.

In Chase at **1080 × 700** or **1280 × 720**, with device pixel ratio 1 and
the supported four-sample WebGL 2 renderer, Dispatch gives a short readiness
notice when it has received and certified the existing world tile. Begin Flight
does not wait. If the finish is not ready, the original building is used for
that flight. Changing the viewport or view also returns to the original wall.
The original authenticated tile request is reused; the simulator does not fetch a
second copy of the building bank. The optional artist chunk is route-scoped.

[Early comparison](matched-early-1x.png) · [Later comparison](matched-later-1x.png)

These are unscaled crops from two matched draws in a normal advancing flight.
The left side is original. The right side is the authored wall in the same
world, with the existing terrain, weather, aircraft, roof, and neighbors.
The separate marker-free build uses the same geometry. See the verified
numbers and scope in [the original native summary](native-summary.json)
and [the 1280 × 720 runtime verification](wide-verification.json).
