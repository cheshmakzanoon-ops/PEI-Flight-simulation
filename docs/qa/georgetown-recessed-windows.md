# Georgetown: recessed residential windows

Open the simulator with `?departure=georgetown-low` and use **Standard Chase** at 1200 × 760 and 1× display scale. The new detail is limited to two exterior walls of one home. Seven opaque window recesses give those walls depth instead of relying only on a printed pattern.

The underlying house remains the one already mapped in the simulator. The roof, footprint, surrounding streets, neighboring buildings, St. David’s Church and its ground lighting retain their original sources and draw paths. The window arrangement is original artwork, not a measurement of the real house.

The existing neighborhood renderer keeps control of the draw order. The new geometry shares its established facade shading on the flat wall surfaces, then uses separate shading inside the window reveals. The home still draws once. The optional artwork is prepared in Dispatch; **Begin flight** never waits for it, and an early departure or unavailable file keeps the original scenery for that flight.

## Flight-view comparison

These are literal crops from two ordinary flight positions, at the same camera position before and after each change. The surrounding pixels and alpha matched exactly, and the original image returned when the detail was removed.

| Position | Existing finish | With the window recesses |
| --- | --- | --- |
| First view | ![First view before](georgetown-recessed-windows/eye-1-original.png) | ![First view after](georgetown-recessed-windows/eye-1-windows.png) |
| Second view | ![Second view before](georgetown-recessed-windows/eye-2-original.png) | ![Second view after](georgetown-recessed-windows/eye-2-windows.png) |

## Playback and performance checks

The normal departure, missing-art fallback and early departure are checked
separately. The paired performance check matches frames from the same
street corridor and repeats the comparison in reverse order. It measures
browser callback time under software rendering; it does not estimate FPS
on a player's GPU.

[View the machine-readable check results](georgetown-recessed-windows.json).
