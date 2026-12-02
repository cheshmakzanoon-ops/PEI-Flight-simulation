# O’Leary railway-side roof finish

On the ordinary O’Leary railway-side chase pass, the low, flat roof now has a muted rolled-roof seam pattern. The pitched roof gives a separate, quieter read. This changes the finish of existing roof faces, not their shape, footprint, elevation, or shadows. The walls, road, ground, and flight physics are not part of this change. It is not a building survey or a claim of photorealism.

The optional finish warms while Dispatch is already available. The original geometry, material, and draw order stay available. Beginning early, a missing asset, an unsupported view, or loss of the original route prerequisites leaves the original finish in place. There is no new control to enable. The proof comparison material and capture code are not shipped.

## Verification

- Real ordinary-flight check: 35 consecutive native world draws across the before, entry, full-strength, exit, and after segments. The fade was visible at intermediate strengths; the original finish drew at both ends.
- Real missing-asset check: an empty HTTP 404 for the optional module, followed by Chromium cancelling that same request before the trusted Start. Then, 35 consecutive world draws used the original building material and typed geometry, with unchanged ground and road materials and draw order.
- Checked in Chromium/WebGL at 1200×760, DPR 1, on the existing chase pass. No claim is made for other visual profiles.
