# Charlottetown waterfront: recessed windows

On **Charlottetown waterfront · low pass**, Standard scenery can show a rebuilt
street-facing wall on one short building near the original waterfront road.
The older wall suggested windows with a repeated flat pattern. This model
sets ten openings back into the wall and builds out their jambs, frames and
opaque glazing. The wall finish is original art, not a survey of the building’s
materials, windows, current use or tenants.

Fly straight in **Chase** to find the short building toward the lower left
on the first waterfront approach. The verified rendering mode is a
1200 × 760 drawing buffer at 1×. The optional enhancement is prepared while
the original scene remains playable; beginning before it is ready or loading
without the optional asset retains the original building. The attached gable,
other buildings, road, sidewalk layout and shoreline are unchanged.

![Same-camera crop showing stock façade and original recessed-window artwork, left to right](charlottetown-waterfront-recessed-wall-comparison.png)

## Model and source

The source is the existing LiDAR-derived building shell in q12000111
(Natural Resources Canada data; see [world data](../WORLD.md)). Subject
/180, wall edge 2 is the only replaced face. The source footprint, toe and
top line match the stock owner. The rest of the tile preserves its exact
original corner order, including the previously released
[seaward roof finish](quartermaster-seaward-roof.md). No new flight physics,
collisions, street layout, shop names or photo assets are part of this change.

The packed art is 5,151 bytes. It adds 810 unindexed vertices and replaces
the two stock wall triangles on that face. The remaining 79,626 original
vertex references are kept in order so the old roof retains its existing
same-route shader and geometry.
