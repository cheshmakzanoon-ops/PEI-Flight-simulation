# East Kensington: recessed building fronts

On **Kensington · measured gables pass**, three existing virtual frontages
use grouped recesses rather than repeating rectangles on flat walls. The
fronts retain their original outside edges, eaves, roofs, and below-window
wall seams. New sash, frame, and recess geometry sits behind the wall
plane. Original wall faces remain intact around the openings; the other
walls and nearby buildings are unchanged.

This is authored frontage art fitted to the existing building geometry.
It does not reconstruct surveyed window dimensions, current paint, indoor
rooms, or actual property use. The released pavement and foundation
lighting remain separate effects on the same departure and keep their
original geometry. No road routing, terrain, collision, or flight handling
changed.

Use **Standard** and **Chase** at the tested 1200 × 760 viewport and 1×
pixel density. The new fronts ease into view around the eastbound
close pass, then fade back to stock; the detail is not persistent at all
view angles or across the rest of town. If the optional frontage module
does not load, the simulator uses the original buildings and retains the
released pavement and foundation lighting.

## Matched flyover comparison

1. [First matched unscaled flyover](kensington-east-recessed-fronts-1.webp)
2. [Second matched unscaled flyover](kensington-east-recessed-fronts-2.webp)

The two views are exact current-world comparisons: two candidate and
restored original renders at the same natural camera positions, with
both the released road and foundation treatments physically active.
The body at zero gain and the restored original match the untouched
view byte-for-byte. The comparison changed only the three signed
wall interiors, outside the HUD. A separate ordinary flight checked
36 consecutive advancing scene paints through the detail transition.
These checks are for this flyover, not hardware performance or a
measurement of real windows. The comparison driver does not ship.
